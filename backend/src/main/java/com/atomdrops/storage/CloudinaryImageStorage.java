package com.atomdrops.storage;

import com.atomdrops.common.ApiException;
import com.atomdrops.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Signed uploads through Cloudinary's REST API, so no SDK is needed. */
public class CloudinaryImageStorage implements ImageStorage {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryImageStorage.class);
    private static final String FOLDER = "atomdrops/products";

    private final AppProperties.Cloudinary config;
    private final RestClient http;

    public CloudinaryImageStorage(AppProperties.Cloudinary config) {
        this.config = config;
        this.http = RestClient.create("https://api.cloudinary.com/v1_1/" + config.cloudName() + "/image");
    }

    @Override
    public StoredImage save(byte[] data, ImageType type) {
        MultiValueMap<String, Object> form = signed(Map.of("folder", FOLDER));
        form.add("file", new ByteArrayResource(data) {
            @Override
            public String getFilename() {
                return "image." + type.extension;
            }
        });
        try {
            Map<?, ?> res = post("/upload", form);
            return new StoredImage((String) res.get("secure_url"), "cloudinary:" + res.get("public_id"));
        } catch (RestClientException e) {
            log.error("Cloudinary upload failed: {}", e.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "IMAGE_UPLOAD_FAILED", "The image could not be uploaded. Please try again.");
        }
    }

    @Override
    public void delete(String key) {
        if (key == null || !key.startsWith("cloudinary:")) return;
        try {
            post("/destroy", signed(Map.of("public_id", key.substring("cloudinary:".length()))));
        } catch (RestClientException e) {
            log.warn("Could not delete image {}: {}", key, e.getMessage());
        }
    }

    private Map<?, ?> post(String path, MultiValueMap<String, Object> form) {
        return http.post().uri(path).contentType(MediaType.MULTIPART_FORM_DATA).body(form).retrieve().body(Map.class);
    }

    /** Cloudinary signature: SHA-1 of the sorted parameters followed by the API secret. */
    private MultiValueMap<String, Object> signed(Map<String, String> params) {
        TreeMap<String, String> all = new TreeMap<>(params);
        all.put("timestamp", String.valueOf(Instant.now().getEpochSecond()));
        String toSign = all.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue()).collect(Collectors.joining("&"));
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        all.forEach(form::add);
        form.add("api_key", config.apiKey());
        form.add("signature", sha1(toSign + config.apiSecret()));
        return form;
    }

    private static String sha1(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-1").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
