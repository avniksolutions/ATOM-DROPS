package com.atomdrops.user;

/** CUSTOMER accounts start ACTIVE; SELLER and REPAIRER start PENDING until an admin reviews them. */
public enum UserStatus { ACTIVE, PENDING, REJECTED, SUSPENDED }
