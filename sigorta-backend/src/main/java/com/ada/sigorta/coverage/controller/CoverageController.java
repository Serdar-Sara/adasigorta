package com.ada.sigorta.coverage.controller;

import com.ada.sigorta.coverage.model.Coverage;
import com.ada.sigorta.coverage.repository.CoverageRepository;
import com.ada.sigorta.policy.model.PolicyType;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataIntegrityViolationException;
import java.util.Optional;

@RestController
@RequestMapping("/api/coverages")
@RequiredArgsConstructor
public class CoverageController {

    private final CoverageRepository coverageRepository;

    @GetMapping
    public List<Coverage> listAll(
            @RequestParam(value = "type", required = false) PolicyType type,
            @RequestParam(value = "includeInactive", required = false, defaultValue = "false") boolean includeInactive
    ) {
        if (includeInactive) {
            if (type == null) {
                return coverageRepository.findAllByOrderByNameAsc();
            }
            return coverageRepository.findByPolicyTypeOrderByNameAsc(type);
        }
        if (type == null) {
            return coverageRepository.findByIsActiveTrueOrderByNameAsc();
        }
        return coverageRepository.findByPolicyTypeAndIsActiveTrueOrderByNameAsc(type);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Coverage coverage) {
        if (coverage.getName() == null || coverage.getName().isBlank() ||
            coverage.getPolicyType() == null ||
            coverage.getBasePremium() == null ||
            coverage.getCoverageLimit() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Zorunlu alanlar eksik");
        }
        coverage.setId(null);
        if (coverage.getDescription() == null) coverage.setDescription("");
        try {
            Coverage saved = coverageRepository.save(coverage);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Aynı isim ve poliçe tipi için teminat zaten mevcut");
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Coverage req) {
        Optional<Coverage> opt = coverageRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Teminat bulunamadı");
        }
        Coverage c = opt.get();
        if (req.getName() == null || req.getName().isBlank() ||
            req.getPolicyType() == null ||
            req.getBasePremium() == null ||
            req.getCoverageLimit() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Zorunlu alanlar eksik");
        }
        c.setName(req.getName());
        c.setDescription(req.getDescription() == null ? "" : req.getDescription());
        c.setPolicyType(req.getPolicyType());
        c.setBasePremium(req.getBasePremium());
        c.setCoverageLimit(req.getCoverageLimit());
        c.setActive(req.isActive());
        try {
            Coverage saved = coverageRepository.save(c);
            return ResponseEntity.ok(saved);
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Aynı isim ve poliçe tipi için teminat zaten mevcut");
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Optional<Coverage> opt = coverageRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Teminat bulunamadı");
        }
        coverageRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
