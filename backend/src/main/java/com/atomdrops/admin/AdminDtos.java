package com.atomdrops.admin;

import com.atomdrops.user.UserStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AdminDtos {

    private AdminDtos() {}

    public record StatusChangeRequest(@NotNull UserStatus status, @Size(max = 500) String note) {}

    public record Stats(long pending, long customers, long sellers, long repairers, long suspended, long total) {}
}
