
package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogImage;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BlogImageRepository
        extends JpaRepository<BlogImage, Long> {

    Optional<BlogImage> findByFilename(String filename);

    Optional<BlogImage> findByFilenameAndOwnerId(
            String filename,
            Long ownerId
    );

    List<BlogImage> findByOwnerIdOrderByCreatedAtDesc(
            Long ownerId
    );

    Page<BlogImage> findByOwnerIdOrderByCreatedAtDesc(
            Long ownerId,
            Pageable pageable
    );

    boolean existsByFilename(String filename);

    long countByOwnerId(Long ownerId);

    Optional<BlogImage> findByIdAndOwnerId(
        Long id,
        Long ownerId
);

    @Query("""
        SELECT COALESCE(SUM(image.fileSize), 0)
        FROM BlogImage image
        WHERE image.owner.id = :ownerId
        """)
Long calculateTotalStorageByOwnerId(
        @Param("ownerId") Long ownerId
);
}
