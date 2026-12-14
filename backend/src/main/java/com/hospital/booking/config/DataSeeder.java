package com.hospital.booking.config;

import com.hospital.booking.model.Doctor;
import com.hospital.booking.repository.DoctorRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedDoctors(DoctorRepository doctorRepository) {
        return args -> {
            if (doctorRepository.count() == 0) {
                List<String> defaultSlots = List.of(
                        "09:00 AM", "10:00 AM", "11:30 AM", "02:00 PM", "04:00 PM"
                );
                doctorRepository.saveAll(List.of(
                        new Doctor("Dr. Ananya Sharma", "Cardiology", defaultSlots),
                        new Doctor("Dr. Rohan Verma", "Orthopedics", defaultSlots),
                        new Doctor("Dr. Priya Nair", "Dermatology", defaultSlots),
                        new Doctor("Dr. Kabir Mehta", "General Medicine", defaultSlots)
                ));
            }
        };
    }
}