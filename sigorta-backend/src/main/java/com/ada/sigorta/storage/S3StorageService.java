package com.ada.sigorta.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.AwsSessionCredentials;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "storage.type", havingValue = "s3")
public class S3StorageService implements StorageService {

    private static final Set<String> ALLOWED_EXT = Set.of(".pdf", ".jpg", ".jpeg", ".png");

    private final S3Client s3;
    private final String bucket;
    private final String basePrefix; // e.g., "uploads/" optional

    public S3StorageService(
            @Value("${storage.s3.bucket}") String bucket,
            @Value("${storage.s3.region}") String region,
            @Value("${storage.s3.base-prefix:}") String basePrefix,
            @Value("${aws.access-key-id:}") String accessKeyId,
            @Value("${aws.secret-access-key:}") String secretAccessKey,
            @Value("${aws.session-token:}") String sessionToken
    ) {
        this.bucket = Objects.requireNonNull(bucket, "storage.s3.bucket is required");
        this.basePrefix = normalizePrefix(basePrefix);
        AwsCredentialsProvider cp = buildCredentialsProvider(accessKeyId, secretAccessKey, sessionToken);
        this.s3 = S3Client.builder()
                .region(Region.of(region))
                .credentialsProvider(cp)
                .build();
    }

    private static AwsCredentialsProvider buildCredentialsProvider(String accessKeyId, String secretAccessKey, String sessionToken) {
        boolean hasStatic = accessKeyId != null && !accessKeyId.isBlank() && secretAccessKey != null && !secretAccessKey.isBlank();
        if (hasStatic) {
            if (sessionToken != null && !sessionToken.isBlank()) {
                return StaticCredentialsProvider.create(AwsSessionCredentials.create(accessKeyId, secretAccessKey, sessionToken));
            }
            return StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKeyId, secretAccessKey));
        }
        return DefaultCredentialsProvider.create();
    }

    @Override
    public StoredFile save(MultipartFile file) throws IOException {
        if (file.isEmpty()) throw new IllegalArgumentException("Empty file");
        if (file.getSize() > 10 * 1024 * 1024) throw new IllegalArgumentException("File too large. Max 10MB");

        String original = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "file"));
        if (original.contains("..")) throw new IllegalArgumentException("Invalid filename");
        String ext = getExt(original).toLowerCase();
        if (!ALLOWED_EXT.contains(ext)) throw new IllegalArgumentException("Unsupported file type. Allowed: .pdf, .jpg, .png");

        String stored = UUID.randomUUID().toString().replace("-", "") + ext;
        String key = basePrefix + stored;

        PutObjectRequest put = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream")
                .serverSideEncryption(ServerSideEncryption.AES256)
                .build();

        s3.putObject(put, RequestBody.fromInputStream(file.getInputStream(), file.getSize()));

        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        // absolutePath does not apply to S3; we store the S3 key as a pseudo-path
        return new StoredFile(stored, original, contentType, file.getSize(), Path.of(key));
    }

    @Override
    public Resource loadAsResource(String storedFilename) {
        String key = basePrefix + storedFilename;
        GetObjectRequest get = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .build();
        ResponseInputStream<GetObjectResponse> in = s3.getObject(get);
        return new InputStreamResource(in);
    }

    @Override
    public boolean delete(String storedFilename) {
        String key = basePrefix + storedFilename;
        try {
            s3.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
            return true;
        } catch (S3Exception e) {
            return false;
        }
    }

    @Override
    public List<String> list() {
        ListObjectsV2Request req = ListObjectsV2Request.builder()
                .bucket(bucket)
                .prefix(basePrefix)
                .build();
        ListObjectsV2Response resp = s3.listObjectsV2(req);
        List<String> out = new ArrayList<>();
        if (resp.hasContents()) {
            for (S3Object o : resp.contents()) {
                String key = o.key();
                if (key.endsWith("/")) continue; // skip folders
                String relative = key.startsWith(basePrefix) ? key.substring(basePrefix.length()) : key;
                out.add(relative);
            }
        }
        return out;
    }

    private static String getExt(String filename) {
        int i = filename.lastIndexOf('.');
        return (i >= 0) ? filename.substring(i) : "";
    }

    private static String normalizePrefix(String p) {
        if (p == null || p.isBlank()) return "";
        String n = p.replace("\\", "/");
        if (!n.endsWith("/")) n = n + "/";
        if (n.startsWith("/")) n = n.substring(1);
        return n;
    }
}
