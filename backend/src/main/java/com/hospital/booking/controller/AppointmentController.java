package com.hospital.booking.controller;

import com.hospital.booking.model.Appointment;
import com.hospital.booking.model.Doctor;
import com.hospital.booking.model.Patient;
import com.hospital.booking.repository.AppointmentRepository;
import com.hospital.booking.repository.DoctorRepository;
import com.hospital.booking.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin(origins = "http://localhost:5173")
public class AppointmentController {

    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;

    public AppointmentController(
            AppointmentRepository appointmentRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
    }

    public record BookingRequest(
            Long doctorId,
            String patientName,
            String patientEmail,
            String patientPhone,
            LocalDate appointmentDate,
            String slot
    ) {}

    @GetMapping
    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    @GetMapping("/booked-slots")
    public List<String> getBookedSlots(
            @RequestParam Long doctorId,
            @RequestParam LocalDate date
    ) {
        return appointmentRepository.findByDoctorIdAndAppointmentDate(doctorId, date)
                .stream()
                .filter(a -> "CONFIRMED".equals(a.getStatus()))
                .map(Appointment::getSlot)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> bookAppointment(@RequestBody BookingRequest req) {
        if (req.doctorId() == null || req.appointmentDate() == null || req.slot() == null || req.slot().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Doctor, date, and slot are required."));
        }

        Doctor doctor = doctorRepository.findById(req.doctorId())
                .orElseThrow(() -> new RuntimeException("Doctor not found"));

        boolean alreadyBooked = appointmentRepository.existsByDoctorIdAndAppointmentDateAndSlotAndStatus(
                doctor.getId(), req.appointmentDate(), req.slot(), "CONFIRMED"
        );
        if (alreadyBooked) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "This slot is already booked for the selected date."));
        }

        Patient patient = patientRepository.findByEmail(req.patientEmail())
                .map(existing -> {
                    existing.setName(req.patientName());
                    existing.setPhone(req.patientPhone());
                    return patientRepository.save(existing);
                })
                .orElseGet(() -> new Patient(req.patientName(), req.patientEmail(), req.patientPhone()));

        Appointment saved = appointmentRepository.save(
                new Appointment(doctor, patient, req.appointmentDate(), req.slot(), "CONFIRMED")
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}