using System.Net;
using System.Net.Sockets;
using Hrms.Api.Options;
using Microsoft.Extensions.Options;

namespace Hrms.Api.Infrastructure;

public sealed class NetworkEvaluator
{
    private readonly NetworkOptions _opt;

    public NetworkEvaluator(IOptions<NetworkOptions> opt)
    {
        _opt = opt.Value;
    }

    public bool IsClientAllowed(IPAddress? remote)
    {
        if (_opt.BypassCheck)
            return true;
        if (remote == null)
            return false;
        if (_opt.AllowedCidrs.Length == 0)
            return true;
        if (remote.AddressFamily != AddressFamily.InterNetwork)
            return false;
        foreach (var cidr in _opt.AllowedCidrs)
        {
            if (string.IsNullOrWhiteSpace(cidr))
                continue;
            if (MatchesIpv4Cidr(remote, cidr.Trim()))
                return true;
        }
        return false;
    }

    private static bool MatchesIpv4Cidr(IPAddress ip, string cidr)
    {
        var parts = cidr.Split('/');
        if (parts.Length != 2 || !IPAddress.TryParse(parts[0], out var netIp))
            return false;
        if (!int.TryParse(parts[1], out var prefix) || prefix < 0 || prefix > 32)
            return false;
        var ipBytes = ip.GetAddressBytes();
        var netBytes = netIp.GetAddressBytes();
        if (ipBytes.Length != 4 || netBytes.Length != 4)
            return false;
        uint ipNum = (uint)((ipBytes[0] << 24) | (ipBytes[1] << 16) | (ipBytes[2] << 8) | ipBytes[3]);
        uint netNum = (uint)((netBytes[0] << 24) | (netBytes[1] << 16) | (netBytes[2] << 8) | netBytes[3]);
        uint mask = prefix == 0 ? 0 : 0xFFFFFFFFu << (32 - prefix);
        return (ipNum & mask) == (netNum & mask);
    }
}
