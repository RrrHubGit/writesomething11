
package com.edtech.platform.handwriting.entity;

import com.edtech.platform.handwriting.enums.HandwritingDifficulty;
import com.edtech.platform.handwriting.enums.HandwritingExerciseType;
import com.edtech.platform.lesson.entity.Lesson;
import com.edtech.platform.user.entity.User;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "handwriting_exercises")
public class HandwritingExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private HandwritingExerciseType exerciseType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private HandwritingDifficulty difficulty;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String instructions;

    @Column(length = 500)
    private String referenceFileUrl;

    @Column(nullable = false)
    private Integer maximumAttempts = 5;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lesson_id", nullable = false)
    private Lesson lesson;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    public HandwritingExercise() {
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public HandwritingExerciseType getExerciseType() {
        return exerciseType;
    }

    public void setExerciseType(HandwritingExerciseType exerciseType) {
        this.exerciseType = exerciseType;
    }

    public HandwritingDifficulty getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(HandwritingDifficulty difficulty) {
        this.difficulty = difficulty;
    }

    public String getInstructions() {
        return instructions;
    }

    public void setInstructions(String instructions) {
        this.instructions = instructions;
    }

    public String getReferenceFileUrl() {
        return referenceFileUrl;
    }

    public void setReferenceFileUrl(String referenceFileUrl) {
        this.referenceFileUrl = referenceFileUrl;
    }

    public Integer getMaximumAttempts() {
        return maximumAttempts;
    }

    public void setMaximumAttempts(Integer maximumAttempts) {
        this.maximumAttempts = maximumAttempts;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public void setLesson(Lesson lesson) {
        this.lesson = lesson;
    }

    public User getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(User createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
