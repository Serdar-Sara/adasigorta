package com.ada.sigorta.policy.model;

public enum PolicyStatus {
    PENDING,    // Beklemede
    APPROVED,   // Onaylandı
    REJECTED,   // Reddedildi
    ACTIVE,     // Aktif
    EXPIRED,    // Süresi Dolmuş
    CANCELLED   // İptal Edildi
} 