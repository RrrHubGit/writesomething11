
package com.edtech.platform.handwriting.dto;

import jakarta.validation.constraints.Size;

public class HandwritingAttemptRequest {

    @Size(max = 1000, message = "Student remarks cannot exceed 1000 characters")
    private String studentRemarks;

    public HandwritingAttemptRequest() {
    }

    public String getStudentRemarks() {
        return studentRemarks;
    }

    public void setStudentRemarks(String studentRemarks) {
        this.studentRemarks = studentRemarks;
    }
}
