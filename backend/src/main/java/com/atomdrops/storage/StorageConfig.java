package com.atomdrops.storage;

import com.atomdrops.config.AppProperties;
import java.nio.file.Path;
import java.time.Duration;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class StorageConfig implements WebMvcConfigurer {

    private final AppProperties props;

    public StorageConfig(AppProperties props) {
        this.props = props;
    }

    @Bean
    ImageStorage imageStorage() {
        boolean cloud = props.cloudinary().enabled();
        LoggerFactory.getLogger(StorageConfig.class).info("Product images are stored {}", cloud ? "on Cloudinary" : "in " + uploads());
        return cloud ? new CloudinaryImageStorage(props.cloudinary()) : new LocalImageStorage(uploads());
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/api/files/**")
                .addResourceLocations("file:" + uploads() + "/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic());
    }

    private Path uploads() {
        return Path.of(props.uploadsDir()).toAbsolutePath();
    }
}
