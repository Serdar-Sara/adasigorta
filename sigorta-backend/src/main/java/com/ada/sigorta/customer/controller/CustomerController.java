






package com.ada.sigorta.customer.controller;

import com.ada.sigorta.customer.dto.CustomerRequest;
import com.ada.sigorta.customer.dto.CustomerResponse;
import com.ada.sigorta.customer.dto.CreateCustomerRequest;
import com.ada.sigorta.customer.service.CustomerService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/customer")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    @GetMapping("/me")
    public CustomerResponse getMyCustomerInfo(Authentication authentication) {
        return customerService.getMyCustomerInfo(authentication);
    }

    @PostMapping("/admin/create")
    public void createCustomerByAdmin(@Valid @RequestBody CreateCustomerRequest request) {
        customerService.createCustomerByAdmin(request);
    }

    @PostMapping
    public void updateMyCustomerInfo(Authentication authentication, @Valid @RequestBody CustomerRequest request) {
        customerService.updateMyCustomerInfo(authentication, request);
    }
}















