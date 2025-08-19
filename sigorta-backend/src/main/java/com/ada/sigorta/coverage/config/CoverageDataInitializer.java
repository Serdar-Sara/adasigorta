package com.ada.sigorta.coverage.config;

import com.ada.sigorta.coverage.model.Coverage;
import com.ada.sigorta.coverage.repository.CoverageRepository;
import com.ada.sigorta.policy.model.PolicyType;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.core.io.ClassPathResource;

import java.math.BigDecimal;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
@Slf4j
public class CoverageDataInitializer {

    private final CoverageRepository coverageRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        // Load initial coverage data from JSON if table is empty. Otherwise, do nothing.
        long count = coverageRepository.count();
        if (count > 0) {
            log.info("Coverage table already has {} rows. Skipping seeding.", count);
            return;
        }
        ClassPathResource resource = new ClassPathResource("data/coverages.json");
        if (!resource.exists()) {
            log.warn("No initial coverage data found at classpath:data/coverages.json. Skipping seeding.");
            return;
        }
        try (InputStream is = resource.getInputStream()) {
            List<Coverage> coverages = objectMapper.readValue(is, new TypeReference<List<Coverage>>() {});
            // sanitize ids and defaults
            for (Coverage c : coverages) {
                c.setId(null);
                if (c.getPolicyType() == null) {
                    log.warn("Coverage '{}' has null policyType; skipping.", c.getName());
                }
            }
            coverages.removeIf(c -> c.getPolicyType() == null);
            if (!coverages.isEmpty()) {
                coverageRepository.saveAll(coverages);
                log.info("Seeded {} coverage rows from JSON.", coverages.size());
            } else {
                log.warn("No valid coverage rows parsed from JSON; nothing to seed.");
            }
        } catch (IOException e) {
            log.error("Failed to read initial coverage data JSON", e);
        }
    }
}
