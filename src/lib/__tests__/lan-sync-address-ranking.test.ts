import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { rankLanAddresses } from '../../server/lan-sync.service';
import type { NetworkInterfaceMap } from '../../server/lan-sync.service';

function ipv4(
  address: string,
  internal = false
): { address: string; family: string; internal: boolean } {
  return { address, family: 'IPv4', internal };
}

describe('LAN address ranking for pairing', () => {
  it('prefers the physical Wi-Fi hotspot over VMware and VPN adapters', () => {
    const interfaces: NetworkInterfaceMap = {
      'VMware Network Adapter VMnet1': [ipv4('192.168.153.1')],
      'VMware Network Adapter VMnet8': [ipv4('192.168.68.1')],
      'Wi-Fi': [ipv4('10.113.201.71')],
      'ProtonVPN': [ipv4('10.2.0.2')],
      Ethernet: [ipv4('169.254.217.119')],
    };

    const result = rankLanAddresses(interfaces, 3000);

    assert.equal(result.primaryUrl, 'http://10.113.201.71:3000');
    assert.deepEqual(
      result.addresses.map((entry) => entry.ip),
      ['10.113.201.71']
    );
  });

  it('prefers Wi-Fi over Ethernet when both are physical private networks', () => {
    const interfaces: NetworkInterfaceMap = {
      Ethernet: [ipv4('10.0.0.5')],
      'Wi-Fi': [ipv4('192.168.1.5')],
    };

    const result = rankLanAddresses(interfaces, 3199);

    assert.equal(result.primaryUrl, 'http://192.168.1.5:3199');
    assert.deepEqual(
      result.addresses.map((entry) => entry.ip),
      ['192.168.1.5', '10.0.0.5']
    );
  });

  it('keeps a real Ethernet interface as primary when it is the only physical LAN', () => {
    const interfaces: NetworkInterfaceMap = {
      'VMware Network Adapter VMnet8': [ipv4('192.168.68.1')],
      Ethernet: [ipv4('192.168.7.20')],
    };

    const result = rankLanAddresses(interfaces, 3000);

    assert.equal(result.primaryUrl, 'http://192.168.7.20:3000');
    assert.deepEqual(
      result.addresses.map((entry) => entry.ip),
      ['192.168.7.20']
    );
  });

  it('drops link-local, loopback, IPv6 and virtual-only addresses', () => {
    const interfaces: NetworkInterfaceMap = {
      'Wi-Fi': [
        ipv4('169.254.10.20'),
        ipv4('10.9.9.9', true),
        { address: 'fe80::1', family: 'IPv6', internal: false },
      ],
      Docker: [ipv4('172.17.0.1')],
      ProtonVPN: [ipv4('10.2.0.2')],
    };

    const result = rankLanAddresses(interfaces, 3000);

    assert.deepEqual(result.addresses, []);
    assert.equal(result.primaryUrl, 'http://192.168.1.100:3000');
  });
});
