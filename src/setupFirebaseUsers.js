// setupFirebaseUsers.js - Run this once to set up user roles
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "./services/firebase";

export const setupInitialUsers = async () => {
  const users = [
    {
      email: "patient@test.com",
      password: "patient123",
      role: "patient",
      firstName: "John",
      lastName: "Patient",
      assignedClinicians: ["clinician@test.com"],
    },
    {
      email: "clinician@test.com",
      password: "clinician123",
      role: "clinician",
      firstName: "Dr. Sarah",
      lastName: "Clinician",
      assignedPatients: ["patient@test.com"],
    },
    {
      email: "admin@test.com",
      password: "admin123",
      role: "admin",
      firstName: "System",
      lastName: "Admin",
    },
  ];

  for (const userData of users) {
    try {
      // Create auth user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        userData.email,
        userData.password
      );

      // Create user document in Firestore
      await setDoc(doc(db, "users", userCredential.user.uid), {
        email: userData.email,
        role: userData.role,
        firstName: userData.firstName,
        lastName: userData.lastName,
        createdAt: new Date(),
        ...(userData.role === "patient" && {
          assignedClinicians: userData.assignedClinicians,
        }),
        ...(userData.role === "clinician" && {
          assignedPatients: userData.assignedPatients,
        }),
      });

      console.log(`✅ Created ${userData.role}: ${userData.email}`);
    } catch (error) {
      console.error(`❌ Error creating ${userData.email}:`, error.message);
    }
  }
};

// Run this in your app.js after Firebase initialization
// setupInitialUsers().then(() => console.log("Users setup complete"));
