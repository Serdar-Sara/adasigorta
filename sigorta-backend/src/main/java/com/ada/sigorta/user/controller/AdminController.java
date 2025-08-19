package com.ada.sigorta.user.controller;

import com.ada.sigorta.user.dto.UserDto;
import com.ada.sigorta.user.model.Users;
import com.ada.sigorta.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;
import com.ada.sigorta.customer.dto.CustomerRequest;
import com.ada.sigorta.customer.dto.CustomerResponse;
import com.ada.sigorta.customer.service.CustomerService;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final CustomerService customerService;

    @GetMapping("/users")
    public List<UserDto> getAllUsers() {
        List<Users> users = userRepository.findAll();
        return users.stream()
                .map(UserDto::fromEntity)
                .collect(Collectors.toList());
    }

    @PutMapping("/customers/{id}")
    public void updateCustomer(@PathVariable Long id, @RequestBody CustomerRequest request) {
        customerService.updateCustomer(id, request);
    }

    @DeleteMapping("/customers/{id}")
    public void deleteCustomer(@PathVariable Long id) {
        customerService.deleteCustomer(id);
    }

    @GetMapping("/customers/{id}")
    public CustomerResponse getCustomerById(@PathVariable Long id) {
        return customerService.getCustomerById(id);
    }
} 