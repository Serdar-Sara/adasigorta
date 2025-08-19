package com.ada.sigorta.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface StorageService {
    StoredFile save(MultipartFile file) throws IOException;
    Resource loadAsResource(String storedFilename);
    boolean delete(String storedFilename) throws IOException;
    List<String> list();
}
