
package com.edtech.platform.handwriting.entity;

import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;
import com.edtech.platform.user.entity.User;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "handwriting_practice_attempts",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {
                "student_id",
                "exercise_id",
                "attempt_number"
            }
        )
    }
)
public class HandwritingPracticeAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    private HandwritingExercise exercise;

    @Column(nullable = false)
    private Integer attemptNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private HandwritingAttemptStatus status =
            HandwritingAttemptStatus.IN_PROGRESS;

    @Column(columnDefinition = "TEXT")
    private String studentRemarks;

    @Column(nullable = true)
    private LocalDateTime submittedAt;

    public HandwritingPracticeAttempt() {
    }

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getStudent() {
        return student;
    }

    public void setStudent(User student) {
        this.student = student;
    }

    public HandwritingExercise getExercise() {
        return exercise;
    }

    public void setExercise(HandwritingExercise exercise) {
        this.exercise = exercise;
    }

    public Integer getAttemptNumber() {
        return attemptNumber;
    }

    public void setAttemptNumber(Integer attemptNumber) {
        this.attemptNumber = attemptNumber;
    }

    public HandwritingAttemptStatus getStatus() {
        return status;
    }

    public void setStatus(HandwritingAttemptStatus status) {
        this.status = status;
    }

    public String getStudentRemarks() {
        return studentRemarks;
    }

    public void setStudentRemarks(String studentRemarks) {
        this.studentRemarks = studentRemarks;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }
}
