package com.ada.sigorta.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.AwsSessionCredentials;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.net.URI;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "storage.type", havingValue = "s3")
public class S3PresignService implements AutoCloseable {

    private final String bucket;
    private final String basePrefix;
    private final S3Presigner presigner;

    public S3PresignService(
            @Value("${storage.s3.bucket}") String bucket,
            @Value("${storage.s3.region}") String region,
            @Value("${storage.s3.base-prefix:}") String basePrefix,
            @Value("${aws.access-key-id:}") String accessKeyId,
            @Value("${aws.secret-access-key:}") String secretAccessKey,
            @Value("${aws.session-token:}") String sessionToken
    ) {
        this.bucket = Objects.requireNonNull(bucket);
        this.basePrefix = normalizePrefix(basePrefix);
        AwsCredentialsProvider cp = buildCredentialsProvider(accessKeyId, secretAccessKey, sessionToken);
        this.presigner = S3Presigner.builder()
                .region(Region.of(region))
                .credentialsProvider(cp)
                .build();
    }

    public Map<String, Object> presignUpload(String originalFilename, String contentType, int expiresSeconds) {
        String ext = getExt(originalFilename);
        String stored = UUID.randomUUID().toString().replace("-", "") + ext;
        String key = basePrefix + stored;

        PutObjectRequest put = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType != null ? contentType : "application/octet-stream")
                .build();

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(Duration.ofSeconds(expiresSeconds))
                .putObjectRequest(put)
                .build();

        PresignedPutObjectRequest presigned = presigner.presignPutObject(presignRequest);

        Map<String, Object> out = new HashMap<>();
        out.put("url", presigned.url().toString());
        out.put("method", "PUT");
        out.put("headers", presigned.signedHeaders());
        out.put("key", key);
        out.put("storedFilename", stored);
        out.put("expiresIn", expiresSeconds);
        return out;
    }

    public Map<String, Object> presignDownload(String storedFilename, int expiresSeconds) {
        String key = basePrefix + storedFilename;
        GetObjectRequest get = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofSeconds(expiresSeconds))
                .getObjectRequest(get)
                .build();

        PresignedGetObjectRequest presigned = presigner.presignGetObject(presignRequest);

        Map<String, Object> out = new HashMap<>();
        out.put("url", presigned.url().toString());
        out.put("method", "GET");
        out.put("headers", presigned.signedHeaders());
        out.put("key", key);
        out.put("storedFilename", storedFilename);
        out.put("expiresIn", expiresSeconds);
        return out;
    }

    public Map<String, Object> presignView(String storedFilename, String originalFilename, String contentType, int expiresSeconds) {
        String key = basePrefix + storedFilename;
        String encoded = java.net.URLEncoder.encode(originalFilename != null ? originalFilename : storedFilename, java.nio.charset.StandardCharsets.UTF_8);
        GetObjectRequest.Builder getb = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .responseContentDisposition("inline; filename*=UTF-8''" + encoded);
        if (contentType != null && !contentType.isBlank()) {
            getb = getb.responseContentType(contentType);
        }
        GetObjectRequest get = getb.build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofSeconds(expiresSeconds))
                .getObjectRequest(get)
                .build();

        PresignedGetObjectRequest presigned = presigner.presignGetObject(presignRequest);

        Map<String, Object> out = new HashMap<>();
        out.put("url", presigned.url().toString());
        out.put("method", "GET");
        out.put("headers", presigned.signedHeaders());
        out.put("key", key);
        out.put("storedFilename", storedFilename);
        out.put("expiresIn", expiresSeconds);
        out.put("disposition", "inline");
        return out;
    }

    private static String getExt(String filename) {
        if (filename == null) return "";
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
    public void close() {
        presigner.close();
    }
}
