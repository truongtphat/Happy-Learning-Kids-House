using System.Security.Cryptography;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

// AES-GCM. The owner's id is part of the seal, so a secret copied to another account does not open.
public sealed class SecretBox
{
    private const int KeyBytes = 32;

    private static readonly int _nonceBytes = AesGcm.NonceByteSizes.MaxSize;
    private static readonly int _tagBytes = AesGcm.TagByteSizes.MaxSize;

    private readonly byte[]? _key;

    public SecretBox(IOptions<SecondStepOptions> options)
    {
        if (string.IsNullOrEmpty(options.Value.Key))
        {
            return;
        }

        var key = new byte[KeyBytes];
        _key = Convert.TryFromBase64String(options.Value.Key, key, out var written) && written == KeyBytes
            ? key
            : throw new InvalidOperationException($"SecondStep:Key must be {KeyBytes} random bytes as base64.");
    }

    public bool IsAvailable => _key is not null;

    public byte[] Seal(byte[] secret, Guid ownerId)
    {
        using var aes = new AesGcm(Key(), _tagBytes);
        var box = new byte[_nonceBytes + _tagBytes + secret.Length];
        var nonce = box.AsSpan(0, _nonceBytes);
        RandomNumberGenerator.Fill(nonce);
        aes.Encrypt(nonce, secret, box.AsSpan(_nonceBytes + _tagBytes), box.AsSpan(_nonceBytes, _tagBytes), ownerId.ToByteArray());
        return box;
    }

    public byte[] Open(byte[] box, Guid ownerId)
    {
        using var aes = new AesGcm(Key(), _tagBytes);
        var secret = new byte[box.Length - _nonceBytes - _tagBytes];
        aes.Decrypt(box.AsSpan(0, _nonceBytes), box.AsSpan(_nonceBytes + _tagBytes), box.AsSpan(_nonceBytes, _tagBytes), secret, ownerId.ToByteArray());
        return secret;
    }

    private byte[] Key() => _key ?? throw new InvalidOperationException("SecondStep:Key is not configured.");
}
