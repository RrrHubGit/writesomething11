
package com.edtech.platform.enrollment.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.edtech.platform.enrollment.dto.EnrollmentResponse;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.service.EnrollmentService;
import com.edtech.platform.enrollment.dto.EnrollmentSummaryResponse;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @PostMapping("/courses/{courseId}")
    @ResponseStatus(HttpStatus.CREATED)
    public EnrollmentResponse enrollInCourse(
            @PathVariable Long courseId,
            Authentication authentication
    ) {
        return enrollmentService.enrollInCourse(
                authentication.getName(),
                courseId
        );
    }

    @GetMapping("/my")
    public List<EnrollmentResponse> getMyEnrollments(
            Authentication authentication
    ) {
        return enrollmentService.getMyEnrollments(
                authentication.getName()
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/summary")
public EnrollmentSummaryResponse getEnrollmentSummary() {
    return enrollmentService.getEnrollmentSummary();
}


@PutMapping("/{enrollmentId}/cancel")
public EnrollmentResponse cancelEnrollment(
        @PathVariable Long enrollmentId,
        Authentication authentication
) {
    return enrollmentService.cancelEnrollment(
            authentication.getName(),
            enrollmentId
    );
}

@PreAuthorize("hasRole('ADMIN')")
@GetMapping("/admin/all")
public List<EnrollmentResponse> getAllEnrollments() {
    return enrollmentService.getAllEnrollments();
}


@PreAuthorize("hasRole('ADMIN')")
@GetMapping("/admin/course/{courseId}")
public List<EnrollmentResponse> getEnrollmentsByCourse(
        @PathVariable Long courseId
) {
    return enrollmentService.getEnrollmentsByCourse(courseId);
}

@PreAuthorize("hasRole('ADMIN')")
@PatchMapping("/admin/{enrollmentId}/status")
public EnrollmentResponse updateEnrollmentStatusAdmin(
        @PathVariable Long enrollmentId,
        @RequestParam EnrollmentStatus status
) {
    return enrollmentService.updateEnrollmentStatusAdmin(enrollmentId, status);
}

@PreAuthorize("hasRole('ADMIN')")
@PostMapping("/admin/assign")
@ResponseStatus(HttpStatus.CREATED)
public EnrollmentResponse assignEnrollmentAdmin(
        @RequestParam Long studentId,
        @RequestParam Long courseId,
        @RequestParam(required = false) EnrollmentStatus status
) {
    return enrollmentService.assignEnrollmentAdmin(studentId, courseId, status);
}

}
