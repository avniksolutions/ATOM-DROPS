package com.atomdrops.repair;

public enum RepairStatus {
    OPEN, ACCEPTED, IN_REPAIR, READY, COMPLETED, CANCELLED;

    /** The steps a repair shop may take after its quote is accepted. */
    boolean shopCanMoveTo(RepairStatus next) {
        return switch (this) {
            case ACCEPTED -> next == IN_REPAIR || next == CANCELLED;
            case IN_REPAIR -> next == READY || next == CANCELLED;
            case READY -> next == COMPLETED;
            case OPEN, COMPLETED, CANCELLED -> false;
        };
    }

    boolean customerCanCancel() {
        return this == OPEN || this == ACCEPTED;
    }
}
