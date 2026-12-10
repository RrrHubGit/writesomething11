
package com.edtech.platform.handwriting.repository;

import com.edtech.platform.handwriting.entity.HandwritingSubmissionFile;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HandwritingSubmissionFileRepository
        extends JpaRepository<HandwritingSubmissionFile, Long> {

    List<HandwritingSubmissionFile> findByAttemptIdOrderByUploadedAtAsc(
            Long attemptId
    );

    Optional<HandwritingSubmissionFile> findByStoredFilename(
            String storedFilename
    );

    long countByAttemptId(Long attemptId);

    boolean existsByAttemptId(Long attemptId);
}
