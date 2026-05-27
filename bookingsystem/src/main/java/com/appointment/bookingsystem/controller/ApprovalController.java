package com.appointment.bookingsystem.controller;

import com.appointment.bookingsystem.entity.DeleteApproval;
import com.appointment.bookingsystem.services.ApprovalService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:4200")
@RestController
@RequestMapping("/api/approvals")
public class ApprovalController {

    @Autowired
    private ApprovalService approvalService;

    @PostMapping("/delete")
    public ResponseEntity<DeleteApproval> requestDelete(@RequestBody Map<String, Long> body) {
        Long appointmentId = body.get("appointmentId");
        return ResponseEntity.status(201).body(approvalService.requestDeletion(appointmentId));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<DeleteApproval>> pending() {
        return ResponseEntity.ok(approvalService.listPending());
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Void> approve(@PathVariable("id") Long id) {
        approvalService.approve(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/deny")
    public ResponseEntity<Void> deny(@PathVariable("id") Long id) {
        approvalService.deny(id);
        return ResponseEntity.noContent().build();
    }
}


