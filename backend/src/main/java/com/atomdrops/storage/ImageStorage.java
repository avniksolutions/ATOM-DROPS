package com.atomdrops.storage;

/** Where product images live. Local disk in development, Cloudinary (free plan) when it is configured. */
public interface ImageStorage {

    record StoredImage(String url, String key) {}

    StoredImage save(byte[] data, ImageType type);

    /** Best effort: a failure is logged and never breaks the caller. */
    void delete(String key);
}
