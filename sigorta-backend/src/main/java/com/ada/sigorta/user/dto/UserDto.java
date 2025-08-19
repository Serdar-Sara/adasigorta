package com.ada.sigorta.user.dto;

import com.ada.sigorta.user.model.Role;
import com.ada.sigorta.user.model.Users;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UserDto {
    private Long id;
    private String username;
    private Role role;
    private String customerName;
    private String customerNationalId;
    private String customerPhone;
    private String customerAddress;
    private Long customerId;

    public static UserDto fromEntity(Users user) {
        String customerName = null;
        String customerNationalId = null;
        String customerPhone = null;
        String customerAddress = null;
        Long customerId = null;

        if (user.getCustomer() != null) {
            customerName = user.getCustomer().getName();
            customerNationalId = user.getCustomer().getNationalId();
            customerPhone = user.getCustomer().getPhone();
            customerAddress = user.getCustomer().getAddress();
            customerId = user.getCustomer().getId();
        }

        return UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .role(user.getRole())
                .customerName(customerName)
                .customerNationalId(customerNationalId)
                .customerPhone(customerPhone)
                .customerAddress(customerAddress)
                .customerId(customerId)
                .build();
    }
} 