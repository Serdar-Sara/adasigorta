package com.ada.sigorta.storage;

import java.nio.file.Path;

public record StoredFile(
        String storedFilename,
        String originalFilename,
        String contentType,
        long size,
        Path absolutePath
) {}
