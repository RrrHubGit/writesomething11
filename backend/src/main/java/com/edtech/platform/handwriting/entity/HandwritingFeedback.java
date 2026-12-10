
package com.edtech.platform.handwriting.entity;

import com.edtech.platform.user.entity.User;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "handwriting_feedback")
public class HandwritingFeedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "attempt_id",
        nullable = false,
        unique = true
    )
    private HandwritingPracticeAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by", nullable = false)
    private User reviewedBy;

    @Column(nullable = false)
    private Double score;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String feedbackText;

    @Column(nullable = false, updatable = false)
    private LocalDateTime reviewedAt;

    public HandwritingFeedback() {
    }

    @PrePersist
    protected void onCreate() {
        reviewedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public HandwritingPracticeAttempt getAttempt() {
        return attempt;
    }

    public void setAttempt(HandwritingPracticeAttempt attempt) {
        this.attempt = attempt;
    }

    public User getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(User reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public String getFeedbackText() {
        return feedbackText;
    }

    public void setFeedbackText(String feedbackText) {
        this.feedbackText = feedbackText;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }
}
