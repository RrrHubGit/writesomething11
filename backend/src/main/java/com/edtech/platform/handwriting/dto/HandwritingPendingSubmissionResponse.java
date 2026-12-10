
package com.edtech.platform.handwriting.dto;

import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;

import java.time.LocalDateTime;
import java.util.List;

public class HandwritingPendingSubmissionResponse {

    private Long attemptId;

    private Long studentId;

    private String studentName;

    private Long exerciseId;

    private String exerciseTitle;

    private Integer attemptNumber;

    private HandwritingAttemptStatus status;

    private String studentRemarks;

    private LocalDateTime submittedAt;

    private List<HandwritingSubmissionFileResponse> files;

    public HandwritingPendingSubmissionResponse() {
    }

    public Long getAttemptId() {
        return attemptId;
    }

    public void setAttemptId(Long attemptId) {
        this.attemptId = attemptId;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public Long getExerciseId() {
        return exerciseId;
    }

    public void setExerciseId(Long exerciseId) {
        this.exerciseId = exerciseId;
    }

    public String getExerciseTitle() {
        return exerciseTitle;
    }

    public void setExerciseTitle(String exerciseTitle) {
        this.exerciseTitle = exerciseTitle;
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

    public List<HandwritingSubmissionFileResponse> getFiles() {
        return files;
    }

    public void setFiles(
            List<HandwritingSubmissionFileResponse> files
    ) {
        this.files = files;
    }
}
