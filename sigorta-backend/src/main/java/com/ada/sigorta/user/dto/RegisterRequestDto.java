package com.ada.sigorta.user.dto;

import lombok.Data;
import jakarta.validation.constraints.*;

@Data
public class RegisterRequestDto {
    @NotBlank
    @Size(max = 15)
    private String username;

    @NotBlank
    @Size(min = 6)
    private String password;

    @NotBlank
    @Size(max = 15)
    private String name;

    @NotBlank
    @Pattern(regexp = "^\\d{10}$", message = "Telefon 10 haneli olmalı")
    private String phone;
    private String address;

    @NotBlank
    @Pattern(regexp = "^\\d{11}$", message = "TC 11 haneli olmalı")
    private String nationalId;
}
