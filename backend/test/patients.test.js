import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { startTestServer } from "./helpers/test_server.js";

describe("Patients API (HOS-16)", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("allows a receptionist to register a walk-in patient and returns a unique patient ID", async () => {
    const res1 = await ctx.request("/patients", {
      method: "POST",
      token: "dev:demo-reception-nour",
      body: {
        name: "Youssef Ibrahim",
        email: "youssef.ibrahim@demo.hms",
        phone: "+20 100 000 0003",
        gender: "male",
      },
    });
    assert.equal(res1.status, 201);
    assert.match(res1.body.patient_number, /^P-\d+$/);

    const res2 = await ctx.request("/patients", {
      method: "POST",
      token: "dev:demo-reception-nour",
      body: {
        name: "Layla Mansour",
        email: "layla.mansour@demo.hms",
        phone: "+20 100 000 0004",
      },
    });
    assert.equal(res2.status, 201);
    assert.notEqual(res1.body.patient_number, res2.body.patient_number);
  });

  it("does not accept a Firebase UID supplied for a walk-in patient", async () => {
    const created = await ctx.request("/patients", {
      method: "POST",
      token: "dev:demo-reception-nour",
      body: {
        name: "Omar Fathy",
        email: "omar.fathy@demo.hms",
        phone: "+20 100 000 0006",
        firebase_uid: "demo-patient-mariam",
      },
    });

    assert.equal(created.status, 201);
    const patient = ctx.db.state.patients.find(
      (item) => item.id === created.body.id,
    );
    const user = ctx.db.state.users.find((item) => item.id === patient.user_id);
    assert.match(user.firebase_uid, /^walkin-/);
  });

  it("allows patient self-registration with a valid token and rejects duplicate registration", async () => {
    const created = await ctx.request("/patients/register", {
      method: "POST",
      token: "dev:new-firebase-user-1",
      body: {
        name: "Khaled Nabil",
        email: "khaled.nabil@demo.hms",
        phone: "+20 100 000 0005",
      },
    });
    assert.equal(created.status, 201);
    assert.match(created.body.patient_number, /^P-\d+$/);

    const dup = await ctx.request("/patients/register", {
      method: "POST",
      token: "dev:new-firebase-user-1",
      body: {
        name: "Khaled Nabil",
        email: "khaled.nabil@demo.hms",
        phone: "+20 100 000 0005",
      },
    });
    assert.equal(dup.status, 409);
  });

  it("searches patients by patient ID, name, or phone number", async () => {
    const byCode = await ctx.request("/patients?q=P-1001", {
      token: "dev:demo-reception-nour",
    });
    assert.equal(byCode.status, 200);
    assert.equal(byCode.body.patients.length, 1);
    assert.equal(byCode.body.patients[0].name, "Mariam Adel");

    const byName = await ctx.request("/patients?q=Salma", {
      token: "dev:demo-reception-nour",
    });
    assert.equal(byName.body.patients.length, 1);
    assert.equal(byName.body.patients[0].patient_number, "P-1002");

    const byPhone = await ctx.request("/patients?q=0001", {
      token: "dev:demo-reception-nour",
    });
    assert.equal(byPhone.body.patients.length, 1);
    assert.equal(byPhone.body.patients[0].patient_number, "P-1001");
  });

  it("separates personal and medical info by role", async () => {
    const personal = await ctx.request("/patients/1", {
      token: "dev:demo-reception-nour",
    });
    assert.equal(personal.status, 200);
    assert.equal(personal.body.patient_number, "P-1001");
    assert.equal(personal.body.encounters, undefined);

    const medicalAsReceptionist = await ctx.request("/patients/1/medical", {
      token: "dev:demo-reception-nour",
    });
    assert.equal(medicalAsReceptionist.status, 403);

    const medicalAsDoctor = await ctx.request("/patients/1/medical", {
      token: "dev:demo-doctor-hana",
    });
    assert.equal(medicalAsDoctor.status, 200);
    assert.equal(medicalAsDoctor.body.encounters.length, 1);
    assert.equal(medicalAsDoctor.body.prescriptions.length, 1);
    assert.equal(medicalAsDoctor.body.lab_orders.length, 1);
  });

  it("scopes patient access to their own profile and allows updating it", async () => {
    const own = await ctx.request("/patients/me", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(own.status, 200);
    assert.equal(own.body.name, "Mariam Adel");

    const otherProfile = await ctx.request("/patients/2", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(otherProfile.status, 403);

    const searchAsPatient = await ctx.request("/patients?q=Salma", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(searchAsPatient.status, 403);

    const updated = await ctx.request("/patients/me", {
      method: "PATCH",
      token: "dev:demo-patient-mariam",
      body: {
        name: "Mariam Adel",
        phone: "+20 100 000 0001",
        address: "99 Maadi, Cairo",
        emergency_contact: null,
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.address, "99 Maadi, Cairo");
    assert.equal(updated.body.emergency_contact, null);
  });
});
