package com.ada.sigorta.customer.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.validation.constraints.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerRequest {
    @NotBlank
    @Pattern(regexp = "^\\d{11}$", message = "TC 11 haneli olmalı")
    private String nationalId;

    @NotBlank
    @Size(max = 15)
    private String name;

    @NotBlank
    @Pattern(regexp = "^\\d{10}$", message = "Telefon 10 haneli olmalı")
    private String phone;
    private String address;
}

