package com.atomdrops.order;

/** Every order stays PROCESSING until the payment gateway is connected. */
public enum PaymentStatus {
    PROCESSING, PAID
}
