package com.atomdrops.storage;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class LocalImageStorage implements ImageStorage {

    private static final Logger log = LoggerFactory.getLogger(LocalImageStorage.class);

    private final Path dir;

    public LocalImageStorage(Path dir) {
        this.dir = dir;
    }

    @Override
    public StoredImage save(byte[] data, ImageType type) {
        String name = UUID.randomUUID() + "." + type.extension;
        try {
            Files.createDirectories(dir);
            Files.write(dir.resolve(name), data);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return new StoredImage("/api/files/" + name, "local:" + name);
    }

    @Override
    public void delete(String key) {
        if (key == null || !key.startsWith("local:")) return;
        try {
            Files.deleteIfExists(dir.resolve(key.substring("local:".length())));
        } catch (IOException e) {
            log.warn("Could not delete image {}", key, e);
        }
    }
}
