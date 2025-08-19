package com.ada.sigorta.storage;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "storage.type", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    private static final Set<String> ALLOWED_EXT = Set.of(".pdf", ".jpg", ".jpeg", ".png");

    private final Path root;

    public LocalStorageService(@Value("${storage.local.base-path:uploads}") String basePath) throws IOException {
        this.root = Path.of(basePath).toAbsolutePath().normalize();
        Files.createDirectories(this.root);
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
        Path target = root.resolve(stored).normalize();
        if (!target.startsWith(root)) throw new SecurityException("Invalid target path");

        try (var in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        return new StoredFile(stored, original, contentType, file.getSize(), target);
    }

    @Override
    public Resource loadAsResource(String storedFilename) {
        Path p = root.resolve(storedFilename).normalize();
        if (!p.startsWith(root)) throw new SecurityException("Invalid path");
        var r = new FileSystemResource(p.toFile());
        if (!r.exists() || !r.isReadable()) throw new RuntimeException("File not found");
        return r;
    }

    @Override
    public boolean delete(String storedFilename) throws IOException {
        Path p = root.resolve(storedFilename).normalize();
        if (!p.startsWith(root)) throw new SecurityException("Invalid path");
        return Files.deleteIfExists(p);
    }

    @Override
    public List<String> list() {
        try (var s = Files.list(root)) {
            return s.filter(Files::isRegularFile)
                    .map(root::relativize)
                    .map(Path::toString)
                    .toList();
        } catch (IOException e) {
            return List.of();
        }
    }

    private static String getExt(String filename) {
        int i = filename.lastIndexOf('.');
        return (i >= 0) ? filename.substring(i) : "";
    }
}
