# Đặc tả hệ thống Quản lý nhân sự (HRMS) — cho DEV Frontend

**Phiên bản tài liệu:** 1.2 *(bổ sung luồng & chức năng chi tiết Staff / Manager)*  
**Đối tượng:** Frontend Developer (có thể dùng chung để BE/API đồng bộ contract).  
**Mục tiêu:** Đọc tài liệu này có thể dựng cấu trúc app, routing, form, bảng dữ liệu và gọi API đúng field mà không cần đoán.

---

## 1. Tổng quan sản phẩm

### 1.1 Hai vai trò (actors)

| Vai trò   | Mã trong hệ thống | Giao diện / quyền |
|-----------|-------------------|-------------------|
| Nhân viên | `staff`           | Chỉ dữ liệu của chính mình + chức năng chấm công, xem hợp đồng/lương của mình |
| Quản lý   | `manager`         | Toàn bộ CRUD nhân sự, phòng ban, chức vụ, hợp đồng, chấm công, lương, báo cáo |

**FE bắt buộc:** Sau đăng nhập, đọc `role` (hoặc `roles[]`) từ JWT / `/me` để phân nhánh layout, menu và guard route.

### 1.2 Ràng buộc đăng nhập theo mạng (IP)

**Yêu cầu nghiệp vụ:** Chỉ cho phép đăng nhập khi truy cập từ mạng nội bộ (ví dụ IP LAN / VPN do công ty quy định).

**Lưu ý kỹ thuật cho FE:**

- Gọi `https://api.ipify.org` trả về **IP công cộng** của egress, **không** đảm bảo phản ánh “máy local trong LAN”. Việc **chấp nhận / từ chối đăng nhập phải do Backend** (so sánh IP request với whitelist CIDR, hoặc kiểm tra header từ reverse proxy tin cậy).
- FE có thể gọi endpoint `GET /api/v1/auth/network-status` (hoặc tương đương) để hiển thị cảnh báo “Bạn đang ngoài mạng được phép” **trước** khi user nhập form, nhưng **không** dùng client IP check làm cơ chế bảo mật duy nhất.

### 1.3 Luồng chung sau đăng nhập

1. User mở `/login` → (tuỳ chọn) gọi `GET /auth/network-status` → hiển thị cảnh báo nếu ngoài mạng cho phép.
2. Nhập email/mật khẩu → `POST /auth/login` → lưu session/token theo chính sách dự án.
3. `GET /me` → lấy `role`, `employeeId`, thông tin nhân viên rút gọn.
4. **Điều hướng mặc định**
   - `staff` → `/me` hoặc `/attendance` (tuỳ UX ưu tiên “chấm công đầu ngày”).
   - `manager` → `/employees` hoặc `/reports` (dashboard quản trị).

```mermaid
flowchart LR
  A[Login] --> B{GET /me}
  B -->|role staff| C[Shell Staff]
  B -->|role manager| D[Shell Manager]
  C --> E[Hồ sơ / Chấm công / HĐ / Lương]
  D --> F[NS / Tổ chức / HĐ / CC / Lương / BC]
```

**FE:** Mọi route private bọc guard; route chỉ dành cho `manager` trả `403` hoặc redirect `/forbidden` nếu `staff` cố truy cập.

---

### 1.4 Nhân viên (`staff`) — menu, luồng & chức năng

#### Menu / điều hướng gợi ý

| Mục menu        | Route           | Mục đích ngắn |
|-----------------|-----------------|---------------|
| Trang chủ / Tôi | `/me`           | Hồ sơ, phòng ban, chức vụ (đọc); chỉnh sửa field được phép |
| Hợp đồng        | `/me/contracts` | Danh sách hợp đồng của tôi, xem chi tiết, tải file scan |
| Chấm công       | `/attendance`   | Vào ca / Ra ca trong ngày, lịch sử theo khoảng ngày |
| Lương           | `/me/payroll`   | Chọn kỳ `periodCode`, xem các khoản, tải phiếu lương |
| Đăng xuất       | —               | Xoá token / gọi `POST /auth/logout` nếu có |

*(Tuỳ sản phẩm có thể gộp “Trình độ & kỹ năng”, “Tệp đính kèm” vào tab con trong `/me` nếu staff được xem.)*

#### Luồng nghiệp vụ chính

**A. Một ngày làm việc (chấm công)**  
1. Vào `/attendance`.  
2. Gọi API lấy bản ghi **hôm nay** (ví dụ `GET /attendance/me?from=today&to=today` hoặc endpoint chuyên dụng nếu BE cung cấp).  
3. Nếu chưa có `check_in_at` → hiển thị nút **Vào ca** → `POST /attendance/check-in`.  
4. Nếu đã vào, chưa có `check_out_at` → **Ra ca** → `POST /attendance/check-out`.  
5. Nếu đã đủ hai lần → chỉ hiển thị giờ đã ghi nhận (read-only).  
6. Lỗi (đã chấm, ngoài giờ, policy BE) → toast + message từ `error.message`.

**B. Xem / cập nhật hồ sơ cá nhân**  
1. `/me` → `GET /employees/me`.  
2. Hiển thị: thông tin cá nhân, `departmentName`, `jobPositionName` (phòng ban/chức vụ **chỉ đọc** trừ khi nghiệp vụ cho phép staff đổi — mặc định chỉ manager sửa).  
3. Lưu thay đổi → `PATCH /employees/me` *(hoặc `PATCH /employees/:id` giới hạn field — thống nhất với BE)*.  
4. Đổi ảnh đại diện: `POST /files/upload` → `PATCH` với `avatarFileId`.

**C. Trình độ & kỹ năng (nếu mở cho staff)**  
- `GET /employees/me/qualifications` — xem danh sách.  
- *Chính sách phổ biến:* staff **chỉ xem**; mọi CRUD do manager trên hồ sơ nhân viên. Nếu cho staff tự khai báo: `POST/PATCH/DELETE` trên `/employees/me/qualifications` *(endpoint mirror — BE quyết định)*.

**D. Tệp đính kèm cá nhân (nếu có)**  
- `GET .../files` phạm vi `me` — xem CV/giấy tờ; tải file qua URL/download.  
- Thường **không** cho staff xóa hợp đồng do HR tạo.

**E. Hợp đồng của tôi**  
1. `/me/contracts` → `GET /contracts/me`.  
2. Bảng/card: loại HĐ, ngày bắt đầu/kết thúc, lương HĐ (nếu có), nút tải scan.  
3. **Không** tạo/sửa/xóa hợp đồng (read-only).

**F. Lương**  
1. `/me/payroll` → `GET /payroll/period-codes` *(nếu staff được gọi — hoặc BE trả danh sách kỳ có dữ liệu của user)*.  
2. Chọn `periodCode` → `GET /payroll/me?periodCode=...`.  
3. Hiển thị các cột DTO (`baseSalary`, `allowance`, …, `netSalary`, `note`, `isLocked`).  
4. Nút **Tải phiếu lương** → `GET /payroll/me/slip?periodCode=...` *(blob download)*.

#### Tóm tắt quyền `staff` (cho FE guard & ẩn nút)

| Chức năng              | Xem | Tạo/Sửa/Xóa |
|------------------------|-----|----------------|
| Hồ sơ bản thân         | Có  | Sửa field được phép (theo BE) |
| Phòng ban / chức vụ    | Có  | Không |
| Qualifications         | Có / Tuỳ policy | Tuỳ policy |
| Tệp cá nhân            | Có  | Tuỳ policy |
| Hợp đồng (của tôi)     | Có  | Không |
| Chấm công (của tôi)    | Có  | Chỉ check-in/out theo luồng |
| Lương (của tôi)        | Có  | Không |s
| Danh sách NV toàn CTY  | Không | Không |
| Báo cáo quản trị       | Không | Không |

---

### 1.5 Quản lý (`manager`) — menu, luồng & chức năng

#### Menu / điều hướng gợi ý

| Mục menu     | Route                 | Mục đích ngắn |
|--------------|----------------------|---------------|
| Nhân viên    | `/employees`         | Danh sách, tạo mới, tìm kiếm, vào chi tiết |
| Chi tiết NV  | `/employees/:id`     | Tab: Thông tin \| Trình độ & kỹ năng \| Tệp & HĐ |
| Phòng ban    | `/org/departments`   | CRUD phòng ban |
| Chức vụ      | `/org/positions`     | CRUD chức vụ |
| Hợp đồng     | `/contracts`         | Toàn công ty: lọc NV, ngày, xem nhanh |
| Chấm công    | `/attendance/overview` | Bảng theo ngày/NV/phòng ban |
| Lương        | `/payroll`           | Theo `periodCode`: danh sách bản ghi, sửa, khóa, export |
| Báo cáo      | `/reports`           | Widget / bảng tổng hợp từ API |
| *(Tuỳ chọn)* | `/audit-logs`        | Đọc nhật ký thao tác |

#### Luồng nghiệp vụ chính

**A. Thêm nhân viên mới**  
1. `/employees` → nút **Thêm** → form `POST /employees`.  
2. Gán `departmentId`, `jobPositionId`, mã NV, họ tên, …  
3. (Tuỳ chọn) Upload avatar, thêm qualifications, thêm `employee_files` / hợp đồng ngay tại bước sau trong chi tiết.

**B. Quản lý một nhân viên**  
1. Mở `/employees/:id`.  
2. **Tab Thông tin:** `GET` + `PATCH /employees/:id`.  
3. **Tab Trình độ & kỹ năng:** CRUD `/employees/:id/qualifications`.  
4. **Tab Tệp & HĐ:** CRUD `/employees/:id/files` — tách UI: tệp thường vs. dòng `category=contract` (form thêm ngày, loại HĐ, file scan).

**C. Tổ chức**  
1. CRUD phòng ban — trước khi xóa, BE có thể chặn nếu còn NV → FE hiển thị lỗi.  
2. CRUD chức vụ — tương tự.

**D. Theo dõi hợp đồng toàn công ty**  
1. `/contracts` → `GET /contracts?employeeId=&from=&to=&page=`.  
2. Click dòng → deep link tới `/employees/:id` tab HĐ hoặc drawer chi tiết.

**E. Giám sát chấm công**  
1. `/attendance/overview` → `GET /attendance?departmentId=&employeeId=&from=&to=`.  
2. Bảng: nhân viên, ngày, giờ vào/ra, ghi chú.  
3. *Phiên bản tối giản:* không màn sửa tay trên FE trừ BE bổ sung `PATCH /attendance/:id`.

**F. Kỳ lương**  
1. Chọn `periodCode` (`GET /payroll/period-codes`).  
2. `GET /payroll/entries?periodCode=` — lọc NV nếu cần.  
3. Tạo/sửa bản ghi: `POST` / `PATCH /payroll/entries/:id` khi `isLocked = false`.  
4. **Khóa** kỳ hoặc từng dòng: `POST .../lock` *(theo spec mục 4.9)*.  
5. **Export** khi cần.

**G. Báo cáo**  
1. `/reports` gọi các endpoint tổng hợp (headcount, HĐ sắp hết hạn, …).  
2. Chỉ đọc dữ liệu; không chỉnh sửa nguồn tại đây.

#### Tóm tắt quyền `manager`

| Chức năng           | Quyền |
|---------------------|--------|
| Nhân viên           | Xem danh sách toàn CTY; CRUD; xem mọi chi tiết |
| Phòng ban, chức vụ  | CRUD |
| Qualifications / files của bất kỳ NV | CRUD theo API |
| Hợp đồng            | Xem toàn CTY; tạo/sửa/xóa qua `employee_files` + list `/contracts` |
| Chấm công           | Xem mọi bản ghi (filter); không tự check-in thay NV *(trừ tính năng điều chỉnh nếu BE thêm sau)* |
| Lương               | Xem/sửa/khóa/export theo kỳ |
| Báo cáo / audit     | Xem |

#### Ghi chú triển khai FE

- **Hai shell layout:** `StaffLayout` (menu hẹp) vs `ManagerLayout` (sidebar đầy đủ) — cùng codebase, khác `nav` theo `role` từ `/me`.  
- **Deep link:** Staff không bao giờ thấy URL `/employees` list; nếu gõ tay → redirect `/forbidden` hoặc `/me`.  
- **Dữ liệu nhạy cảm:** Lương/HĐ chỉ render khi đã có response thành công; ẩn nút hành động không thuộc quyền để giảm gọi API 403.

---

## 2. Cấu trúc thư mục gốc dự án (đề xuất monorepo)

FE và BE có thể tách repo; dưới đây là **root** thống nhất để team cùng nhìn một chỗ.

```text
quan-ly-nhan-su/
├── apps/
│   ├── web/                          # SPA Frontend (React/Vue/Angular — team chọn)
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/                  # bootstrap, providers, router
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── employees/        # Core HR + qualifications + files (gồm hợp đồng)
│   │   │   │   ├── org/              # phòng ban, chức vụ
│   │   │   │   ├── contracts/      # (tuỳ chọn) màn list hợp đồng — gọi API filter category=contract
│   │   │   │   ├── attendance/
│   │   │   │   ├── payroll/
│   │   │   │   └── reports/
│   │   │   ├── shared/               # components, hooks, utils, api client
│   │   │   └── assets/
│   │   ├── .env.example
│   │   └── package.json
│   └── api/                          # Backend API
│       ├── src/
│       └── package.json
├── packages/                         # (tuỳ chọn) shared types OpenAPI client
│   └── api-types/
├── docs/
│   └── luongduan.md                  # bản đặc tả này (hoặc mirror)
├── docker-compose.yml                # (tuỳ chọn) DB + api + web
└── README.md
```

**FE cần biến môi trường tối thiểu:**

- `VITE_API_BASE_URL` / `NEXT_PUBLIC_API_URL`: base URL API (ví dụ `http://localhost:8080/api/v1`).

---

## 3. Quy ước API (contract chung)

- **Base path:** `/api/v1`
- **Format:** JSON, UTF-8
- **Auth:** Header `Authorization: Bearer <access_token>`
- **Phân trang list (chuẩn):** query `page` (1-based), `pageSize` (mặc định 20, max 100), `sort`, `order` (`asc`|`desc`)
- **Response list có phân trang:**

```json
{
  "data": [],
  "meta": { "page": 1, "pageSize": 20, "totalItems": 0, "totalPages": 0 }
}
```

- **Lỗi (chuẩn):**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable",
    "details": [{ "field": "email", "message": "..." }]
  }
}
```

- **Upload file:** `multipart/form-data`, field name thống nhất `file`; response trả `fileId`, `url` (signed URL hoặc path public nội bộ).

---

## 4. Bảng database & mapping field ↔ API

Kiểu dữ liệu dưới đây là **gợi ý DB (PostgreSQL)**; FE chỉ cần **JSON type** tương ứng (string / number / boolean / ISO 8601 date string).

**Nguyên tắc đơn giản hóa (v1.1):**

- Một bảng **`employee_qualifications`** thay cho `employee_education` + `employee_skills`.
- Một bảng **`employee_files`** thay cho `employee_documents` + **`contracts`** (hợp đồng là các dòng `category = contract` kèm vài cột ngày/loại; file scan là `file_id` tuỳ chọn).
- **Không** có bảng `work_schedules` / `employee_schedules` — giờ chuẩn để tính trễ/sớm (nếu sau này cần) do **BE cấu hình** (env / hằng số), không lưu DB.
- **Không** có bảng `payroll_periods` — chỉ còn **`payroll_entries`**: mỗi dòng = một nhân viên + một kỳ (`period_code` dạng `YYYY-MM`), có cờ `is_locked`.

---

### 4.1 `users` — tài khoản đăng nhập

| DB column      | Kiểu           | Nullable | Ghi chú |
|----------------|----------------|----------|---------|
| id             | UUID, PK       | NO       | |
| email          | VARCHAR(255)   | NO       | unique |
| password_hash  | VARCHAR        | NO       | FE không nhận |
| employee_id    | UUID, FK → employees.id | YES | 1 user ↔ 0..1 nhân viên (staff thường có) |
| role           | VARCHAR(20)    | NO       | `manager` \| `staff` |
| is_active      | BOOLEAN        | NO       | default true |
| created_at     | TIMESTAMPTZ    | NO       | |
| updated_at     | TIMESTAMPTZ    | NO       | |

**API:** `POST /auth/login`, `POST /auth/refresh`, `GET /me`  
**DTO `Me` (trả cho FE):** `{ id, email, role, employeeId | null, employee: EmployeeSummary | null }`

---

### 4.2 `departments` — phòng ban

| DB column   | Kiểu         | Nullable |
|-------------|--------------|----------|
| id          | UUID, PK     | NO       |
| code        | VARCHAR(50)  | NO       | unique, ví dụ `HR`, `IT` |
| name        | VARCHAR(255) | NO       |
| description | TEXT         | YES      |
| is_active   | BOOLEAN      | NO       | |
| created_at  | TIMESTAMPTZ  | NO       | |
| updated_at  | TIMESTAMPTZ  | NO       | |

**REST:**  
`GET/POST /departments`, `GET/PATCH/DELETE /departments/:id`  
**Body tạo/sửa FE:** `{ code, name, description?, isActive }`

---

### 4.3 `job_positions` — chức vụ

| DB column   | Kiểu         | Nullable |
|-------------|--------------|----------|
| id          | UUID, PK     | NO       |
| code        | VARCHAR(50)  | NO       | unique |
| name        | VARCHAR(255) | NO       | ví dụ Manager, Staff |
| level       | INT          | YES      | thứ bậc (sort) |
| is_active   | BOOLEAN      | NO       | |
| created_at  | TIMESTAMPTZ  | NO       | |
| updated_at  | TIMESTAMPTZ  | NO       | |

**REST:** `GET/POST /job-positions`, `GET/PATCH/DELETE /job-positions/:id`

---

### 4.4 `employees` — hồ sơ nhân viên (Core HR)

| DB column           | Kiểu           | Nullable | Ghi chú |
|---------------------|----------------|----------|---------|
| id                  | UUID, PK       | NO       | |
| employee_code       | VARCHAR(50)    | NO       | unique, mã NV |
| full_name           | VARCHAR(255)   | NO       | |
| avatar_file_id      | UUID, FK → files.id | YES | |
| date_of_birth       | DATE           | YES      | |
| gender              | VARCHAR(20)    | YES      | `male` \| `female` \| `other` \| `unspecified` |
| national_id         | VARCHAR(20)    | YES      | CCCD/CMND |
| phone               | VARCHAR(30)    | YES      | |
| email_personal      | VARCHAR(255)   | YES      | |
| address             | TEXT           | YES      | |
| department_id       | UUID, FK       | NO       | |
| job_position_id     | UUID, FK       | NO       | |
| hire_date           | DATE           | YES      | |
| status              | VARCHAR(20)    | NO       | `active` \| `on_leave` \| `resigned` |
| created_at          | TIMESTAMPTZ    | NO       | |
| updated_at          | TIMESTAMPTZ    | NO       | |

**REST (manager):**  
`GET /employees` (query: `q`, `departmentId`, `status`, phân trang)  
`POST /employees`, `GET/PATCH/DELETE /employees/:id`

**REST (staff):**  
`GET /employees/me` — chỉ bản thân (hoặc dùng `employee` trong `/me`).

**DTO Employee (FE form/list):**

```typescript
type Employee = {
  id: string;
  employeeCode: string;
  fullName: string;
  avatarUrl: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  nationalId: string | null;
  phone: string | null;
  emailPersonal: string | null;
  address: string | null;
  departmentId: string;
  departmentName: string;
  jobPositionId: string;
  jobPositionName: string;
  hireDate: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};
```

---

### 4.5 `employee_qualifications` — học vấn & kỹ năng (gộp 1 bảng)

Thay cho hai bảng `employee_education` và `employee_skills`. Mỗi dòng là **một** mục, phân biệt bằng `kind`.

| DB column     | Kiểu         | Nullable | Ghi chú |
|---------------|--------------|----------|---------|
| id            | UUID, PK     | NO       | |
| employee_id   | UUID, FK     | NO       | |
| kind          | VARCHAR(20)  | NO       | `education` \| `skill` |
| title         | VARCHAR(255) | NO       | Tên trường / tên kỹ năng |
| detail        | VARCHAR(500) | YES      | Một dòng mô tả gọn: ngành, bằng cấp, năm tốt nghiệp / mức độ kỹ năng |
| sort_order    | INT          | NO       | default 0 — thứ tự hiển thị |
| created_at    | TIMESTAMPTZ  | NO       | |

**REST:**  
`GET /employees/:id/qualifications` — query tuỳ chọn `?kind=education|skill`  
`POST /employees/:id/qualifications`  
`PATCH /employees/:id/qualifications/:qid`  
`DELETE /employees/:id/qualifications/:qid`

**Body FE (tạo/sửa):** `{ kind, title, detail?, sortOrder? }`

**DTO:**

```json
{
  "id": "",
  "employeeId": "",
  "kind": "education",
  "title": "Đại học Bách Khoa",
  "detail": "Cử nhân CNTT, 2019",
  "sortOrder": 0,
  "createdAt": ""
}
```

---

### 4.6 `files` — metadata file upload (giữ tối giản)

| DB column      | Kiểu         | Nullable |
|----------------|--------------|----------|
| id             | UUID, PK     | NO       |
| original_name  | VARCHAR(512) | NO       |
| storage_key    | VARCHAR(512) | NO       | |
| mime_type      | VARCHAR(128) | NO       | |
| size_bytes     | BIGINT       | NO       | |
| uploaded_by    | UUID, FK users.id | NO   | |
| created_at     | TIMESTAMPTZ  | NO       | |

**REST:** `POST /files/upload` → `{ id, originalName, mimeType, sizeBytes, downloadUrl }`

---

### 4.7 `employee_files` — giấy tờ & hợp đồng (gộp `employee_documents` + `contracts`)

Một bảng cho CV, giấy tờ, **và** hợp đồng lao động. Hợp đồng = `category = contract`; các cột hợp đồng **chỉ dùng khi** `category = contract`, còn lại để `NULL`.

| DB column       | Kiểu           | Nullable | Ghi chú |
|-----------------|----------------|----------|---------|
| id              | UUID, PK       | NO       | |
| employee_id     | UUID, FK       | NO       | |
| file_id         | UUID, FK → files.id | YES | Bản scan; có thể null nếu chỉ ghi nhận thông tin |
| category        | VARCHAR(30)    | NO       | `cv` \| `contract` \| `id_copy` \| `other` |
| title           | VARCHAR(255)   | YES      | Tiêu đề hiển thị |
| note            | TEXT           | YES      | |
| contract_type   | VARCHAR(50)    | YES      | Chỉ khi `contract`: `probation` \| `official` \| `part_time` \| `other` |
| start_date      | DATE           | YES      | Ngày bắt đầu HĐ |
| end_date        | DATE           | YES      | null = không xác định |
| base_salary     | NUMERIC(14,2)  | YES      | Lương ghi trên HĐ (tuỳ nghiệp vụ) |
| created_at      | TIMESTAMPTZ    | NO       | |
| updated_at      | TIMESTAMPTZ    | NO       | |

**REST (theo nhân viên):**  
`GET /employees/:id/files` — query `?category=`  
`POST /employees/:id/files`  
`PATCH /employees/:id/files/:fid`  
`DELETE /employees/:id/files/:fid`

**Body FE (tạo):**

- Giấy tờ thường: `{ category, fileId?, title?, note? }`
- Hợp đồng: `{ category: "contract", fileId?, title?, note?, contractType, startDate, endDate?, baseSalary? }`

**REST tiện cho màn “Hợp đồng” (cùng bảng, filter sẵn):**

- **Manager:** `GET /contracts` — query `employeeId?`, `from?`, `to?`, phân trang; BE chỉ trả các bản ghi `category = contract`.
- **Staff:** `GET /contracts/me` — hợp đồng của user hiện tại.

**DTO hợp đồng (FE):**

```json
{
  "id": "",
  "employeeId": "",
  "employeeName": "",
  "category": "contract",
  "title": "HĐLĐ chính thức 2026",
  "contractType": "official",
  "startDate": "2026-01-01",
  "endDate": null,
  "baseSalary": "15000000.00",
  "fileId": null,
  "fileDownloadUrl": null,
  "note": null,
  "createdAt": "",
  "updatedAt": ""
}
```

---

### 4.8 `attendance_records` — chấm công (rút gọn)

**Đã bỏ:** bảng `work_schedules` (và mọi liên kết ca làm). Phút trễ / về sớm **không bắt buộc** lưu cột riêng — có thể tính sau trên BE khi có quy tắc giờ (env), hoặc bỏ qua ở phiên bản tối giản.

| DB column    | Kiểu         | Nullable | Ghi chú |
|--------------|--------------|----------|---------|
| id           | UUID, PK     | NO       | |
| employee_id  | UUID, FK     | NO       | |
| work_date    | DATE         | NO       | Theo timezone công ty |
| check_in_at  | TIMESTAMPTZ  | YES      | |
| check_out_at | TIMESTAMPTZ  | YES      | |
| note         | TEXT         | YES      | |
| created_at   | TIMESTAMPTZ  | NO       | |
| updated_at   | TIMESTAMPTZ  | NO       | |

**Unique:** `(employee_id, work_date)` — một bản ghi / ngày; cập nhật check-in rồi check-out trên cùng dòng.

**REST (staff):**

- `POST /attendance/check-in` — body `{ note? }`
- `POST /attendance/check-out`
- `GET /attendance/me?from=&to=`

**REST (manager):**

- `GET /attendance` — filter `employeeId`, `from`, `to`, `departmentId`

**Luồng FE staff:** Chưa có `check_in_at` → nút “Vào ca”; có vào chưa có `check_out_at` → “Ra ca”; đủ hai → chỉ xem.

**Cấu hình giờ làm (không có bảng):** Ví dụ BE đọc `WORK_DAY_START=08:00`, `WORK_DAY_END=17:00` từ env để báo cáo sau này; FE **không** cần gọi API lịch ca.

---

### 4.9 `payroll_entries` — lương theo nhân viên theo kỳ (gộp `payroll_periods` + `payroll_items`)

Một bảng: mỗi dòng = một nhân viên + một **`period_code`** (ví dụ `2026-03`). Không có bảng kỳ riêng; danh sách kỳ trên UI = **distinct `period_code`** từ API hoặc endpoint gợi ý.

| DB column       | Kiểu           | Nullable | Ghi chú |
|-----------------|----------------|----------|---------|
| id              | UUID, PK       | NO       | |
| employee_id     | UUID, FK       | NO       | |
| period_code     | VARCHAR(7)     | NO       | `YYYY-MM` |
| pay_date        | DATE           | YES      | Ngày chi trả (tuỳ chọn) |
| base_salary     | NUMERIC(14,2)  | NO       | |
| allowance       | NUMERIC(14,2)  | NO       | default 0 — gộp phụ cấp |
| bonus           | NUMERIC(14,2)  | NO       | default 0 |
| penalty         | NUMERIC(14,2)  | NO       | default 0 |
| deduction       | NUMERIC(14,2)  | NO       | default 0 — BHXH, thuế… |
| net_salary      | NUMERIC(14,2)  | NO       | BE có thể tự tính khi lưu |
| note            | TEXT           | YES      | Ghi chú một dòng (thay cho bảng dòng chi tiết) |
| is_locked       | BOOLEAN        | NO       | default false — khóa sửa |
| created_at      | TIMESTAMPTZ    | NO       | |
| updated_at      | TIMESTAMPTZ    | NO       | |

**Unique:** `(employee_id, period_code)`

**REST (manager):**

- `GET /payroll/period-codes` — trả ví dụ `["2026-03","2026-02"]` (distinct sort desc) *(tiện cho dropdown)*
- `GET /payroll/entries?periodCode=&employeeId=&page=&pageSize=`
- `POST /payroll/entries` — tạo một dòng (hoặc upsert theo quy ước BE)
- `PATCH /payroll/entries/:id` — sửa khi `is_locked = false`
- `POST /payroll/entries/:id/lock` — set `is_locked = true`
- `GET /payroll/entries/export?periodCode=` — CSV/Excel *(tuỳ chọn)*

**REST (staff):**

- `GET /payroll/me?periodCode=` — bản ghi của mình theo kỳ; không có kỳ thì trả kỳ mới nhất hoặc 404
- `GET /payroll/me/slip?periodCode=` — file phiếu lương *(tuỳ BE)*

**DTO FE (đơn giản, không mảng `lines`):**

```json
{
  "id": "",
  "employeeId": "",
  "employeeName": "",
  "periodCode": "2026-03",
  "payDate": null,
  "baseSalary": "10000000",
  "allowance": "500000",
  "bonus": "0",
  "penalty": "0",
  "deduction": "950000",
  "netSalary": "9550000",
  "note": "Đủ công",
  "isLocked": true,
  "createdAt": "",
  "updatedAt": ""
}
```

---

### 4.10 `audit_logs` *(tuỳ chọn — có thể lược bỏ ở MVP)*

Nếu không làm báo cáo compliance ngay, **có thể không tạo bảng**; khi cần thì thêm sau.

| DB column       | Kiểu         | Nullable |
|-----------------|--------------|----------|
| id              | UUID, PK     | NO       |
| actor_user_id   | UUID, FK     | YES      |
| action          | VARCHAR(100) | NO     |
| entity_type     | VARCHAR(100) | NO     |
| entity_id       | UUID         | YES      |
| payload         | JSONB        | YES      |
| created_at      | TIMESTAMPTZ  | NO       | |

**FE manager:** `GET /audit-logs` (read-only).

---

## 5. Sơ đồ quan hệ (ER tóm tắt)

```text
users ──(employee_id)──► employees
departments ◄── employees ──► job_positions
employees ──< employee_qualifications
employees ──< employee_files ──► files (optional file_id)
employees ──< attendance_records
employees ──< payroll_entries
files ◄── employees.avatar_file_id
```

---

## 6. Menu & route gợi ý cho FE

### 6.1 Chung

| Route        | Mô tả |
|--------------|--------|
| `/login`     | Đăng nhập |
| `/forbidden` | 403 |

### 6.2 Staff

| Route              | Màn hình |
|--------------------|----------|
| `/me`              | Thông tin cá nhân + phòng ban |
| `/me/contracts`    | Hợp đồng của tôi → `GET /contracts/me` |
| `/attendance`      | Chấm công hôm nay + lịch sử |
| `/me/payroll`      | Chọn kỳ (`periodCode`) + xem bảng lương / tải phiếu |

### 6.3 Manager

| Route                 | Màn hình |
|-----------------------|----------|
| `/employees`          | Danh sách + CRUD |
| `/employees/:id`      | Tab: Thông tin \| Trình độ & kỹ năng \| Tệp đính kèm & HĐ |
| `/org/departments`    | CRUD phòng ban |
| `/org/positions`      | CRUD chức vụ |
| `/contracts`          | Danh sách hợp đồng toàn công ty → `GET /contracts` |
| `/attendance/overview`| Bảng chấm công |
| `/payroll`            | Chọn `periodCode` + bảng `payroll_entries` + khóa / export |
| `/reports`            | Thống kê |

**Guard:** `manager` mới vào các route quản trị; `staff` redirect về `/me` nếu cố truy cập.

---

## 7. Chi tiết chức năng theo module (checklist FE)

### 7.1 Core HR — Nhân viên

- **List:** sort/filter phòng ban, trạng thái, search `q`.
- **Form:** `employeeCode` unique, `fullName`, `departmentId`, `jobPositionId` bắt buộc.
- **Avatar:** `POST /files/upload` → `avatar_file_id` trên employee.

### 7.2 Trình độ & kỹ năng

- Một màn hình / tab: danh sách lọc theo `kind` hoặc hai section; CRUD qua `/qualifications`.

### 7.3 Tệp đính kèm & hợp đồng

- Tab “Tệp”: CRUD `employee_files` với `category` khác `contract`.
- Hợp đồng: cùng API, `category=contract` + điền `contractType`, `startDate`, `endDate?`, `fileId?`.
- Màn `/contracts`: bảng đọc từ `GET /contracts` (manager) hoặc chỉnh từ chi tiết nhân viên.

### 7.4 Chấm công

- Staff: màn “hôm nay” + list theo tháng.
- Manager: lọc phòng ban / nhân viên / ngày; không cần UI cấu hình ca.

### 7.5 Lương

- Manager: dropdown `periodCode` từ `GET /payroll/period-codes`, bảng entries, sửa khi chưa khóa, nút khóa từng dòng hoặc theo kỳ *(theo API BE)*.
- Staff: chọn kỳ → xem một object DTO; tải slip nếu có.

### 7.6 Thống kê / báo cáo

- Gợi ý: `GET /reports/headcount-by-department`, `GET /reports/contract-expiring?days=30` *(BE aggregate)*.

---

## 8. Enum & hằng số — `constants/enums.ts`

```text
UserRole: manager | staff
EmployeeStatus: active | on_leave | resigned
Gender: male | female | other | unspecified
QualificationKind: education | skill
EmployeeFileCategory: cv | contract | id_copy | other
ContractType: probation | official | part_time | other
```

**Đã gỡ khỏi schema tối giản (không còn bảng/cột tương ứng bắt buộc):**  
`ContractStatus`, `AttendanceStatus` (present/absent/leave…), `PayrollPeriodStatus` — nếu sau này cần, bổ sung lại trên `employee_files` hoặc `attendance_records`.

---

## 9. Ghi chú bảo mật (ngắn)

- Mọi endpoint nhạy cảm đều cần JWT; staff chỉ được resource của mình (BE enforce).
- File: `GET /files/:id/download` có auth hoặc URL có hạn.
- Token: ưu tiên httpOnly cookie nếu yêu cầu XSS chặt.

---

## 10. Phụ lục — mapping nhanh bảng ↔ feature FE

| DB table                 | Feature folder (gợi ý)      |
|--------------------------|-----------------------------|
| users                    | `features/auth`             |
| departments, job_positions | `features/org`            |
| employees                | `features/employees`        |
| employee_qualifications  | `features/employees`        |
| files + employee_files   | `features/employees` (+ `features/contracts` cho list HĐ) |
| attendance_records       | `features/attendance`       |
| payroll_entries          | `features/payroll`          |
| audit_logs               | `features/reports` *(tuỳ chọn)* |

---
