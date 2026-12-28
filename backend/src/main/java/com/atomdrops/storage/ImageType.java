package com.atomdrops.storage;

import com.atomdrops.common.ApiException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;

/** Accepted image formats, detected from the file's first bytes because names and content types can lie. */
public enum ImageType {
    JPEG("jpg"), PNG("png"), WEBP("webp");

    public final String extension;

    ImageType(String extension) {
        this.extension = extension;
    }

    public static ImageType detect(byte[] d) {
        if (d.length > 12) {
            if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return JPEG;
            if ((d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return PNG;
            if (ascii(d, 0).equals("RIFF") && ascii(d, 8).equals("WEBP")) return WEBP;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "IMAGE_TYPE", "Only JPG, PNG or WebP images are allowed.");
    }

    private static String ascii(byte[] d, int from) {
        return new String(d, from, 4, StandardCharsets.US_ASCII);
    }
}
