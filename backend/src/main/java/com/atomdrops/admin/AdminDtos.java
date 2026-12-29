package com.atomdrops.admin;

import com.atomdrops.user.UserStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class AdminDtos {

    private AdminDtos() {}

    public record StatusChangeRequest(@NotNull UserStatus status, @Size(max = 500) String note) {}

    public record HiddenRequest(@NotNull Boolean hidden) {}

    /** One product, order or repair request in the admin lists. Fields that do not apply are null. */
    public record ContentRow(Long id, String title, String shop, String customer, String detail, Long amount, String status,
                             boolean hidden, Instant createdAt) {}

    public record Stats(long pending, long customers, long sellers, long repairers, long suspended, long total) {}
}
