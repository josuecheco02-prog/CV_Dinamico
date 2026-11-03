const assert = require("node:assert/strict");
const express = require("express");
const {
  createSqlServerProfileRepository,
} = require("../src/repositories/sqlserver-profile.repository");
const { getSqlServerConfig } = require("../src/repositories/profile.repository");
const { createProfileImportService } = require("../src/services/profile-import.service");
const profileRoutes = require("../src/routes/profile.routes");

const TEST_DATABASE_PREFIX = "CVPerfilCrudTest_";
const profile = {
  personal: {
    name: "Prueba de integración",
    role: "Desarrollador",
    tagline: "Perfil temporal",
    location: "Toluca",
    email: "crud-test@example.invalid",
    phone: "5550000000",
    avatar: "/uploads/test-avatar.jpg",
    socials: { github: "", linkedin: "", portfolio: "" },
  },
  bio: { summary: "Perfil temporal para pruebas.", highlights: ["Unicode: ñ, á, ü"] },
  academic: [{
    id: "test-ac-1",
    degree: "Ingeniería",
    institution: "Universidad de prueba",
    period: { start: "2020", end: "2024" },
    description: "Registro temporal",
    order: 0,
    visible: true,
  }],
  skills: [
    {
      id: "test-sk-1",
      name: "Angular",
      category: "frontend",
      level: "advanced",
      icon: "angular",
      order: 0,
      visible: true,
    },
    {
      id: "test-sk-2",
      name: "SQL Server",
      category: "backend",
      level: "intermediate",
      icon: "database",
      order: 1,
      visible: true,
    },
  ],
  experience: [
    {
      id: "test-ex-1",
      company: "Empresa de prueba",
      role: "Desarrollador",
      period: { start: "2024-01", end: null },
      current: true,
      description: "Experiencia temporal",
      technologies: ["Node.js", "SQL Server"],
      achievements: ["Prueba CRUD"],
      order: 0,
      visible: true,
    },
    {
      id: "test-ex-2",
      company: "Empresa anterior",
      role: "Practicante",
      period: { start: "2023-01", end: "2023-12" },
      current: false,
      description: "Experiencia anterior",
      technologies: ["SQL Server"],
      achievements: [],
      order: 1,
      visible: true,
    },
  ],
  projects: [
    {
      id: "test-pr-1",
      name: "Proyecto temporal",
      description: "Proyecto para CRUD",
      technologies: ["Express"],
      category: "web",
      status: "active",
      featured: true,
      links: { repo: "", demo: "" },
      order: 0,
      visible: true,
    },
    {
      id: "test-pr-2",
      name: "Otro proyecto",
      description: "Proyecto no destacado",
      technologies: ["SQL Server"],
      category: "backend",
      status: "active",
      featured: false,
      links: { repo: "", demo: "" },
      order: 1,
      visible: true,
    },
  ],
  certifications: [{
    id: "test-cert-1",
    name: "Certificado temporal",
    issuer: "Emisor",
    date: "2025",
    credentialUrl: "",
    badge: "test",
    order: 0,
    visible: true,
  }],
  achievements: [{
    id: "test-ach-1",
    title: "Logro temporal",
    description: "Descripción",
    date: "2025",
    type: "recognition",
    order: 0,
    visible: true,
  }],
  sections: [{ id: "hero", label: "Inicio", visible: true, order: 0 }],
  pdfCertifications: [{
    id: "test-pdf-1",
    name: "PDF temporal",
    issuer: "Emisor",
    date: "2025",
    order: 0,
    visible: true,
  }],
  visits: 2,
  userIds: ["visitor-1", "visitor-2"],
};

const main = async () => {
  const config = getSqlServerConfig();
  if (!config.database.startsWith(TEST_DATABASE_PREFIX)) {
    throw new Error(
      `SQL_DATABASE debe comenzar con "${TEST_DATABASE_PREFIX}" para ejecutar pruebas destructivas aisladas.`,
    );
  }

  const repository = createSqlServerProfileRepository(config);
  const importer = createProfileImportService(repository);
  let server;

  try {
    const emptyStatus = await repository.getImportStatus(profile);
    assert.equal(emptyStatus.initialized, false, "la base temporal ya está inicializada");
    assert.ok(
      Object.values(emptyStatus.rowCounts).every((count) => count === 0),
      "la base temporal contiene registros",
    );

    const preview = await importer.preview(profile);
    assert.equal(preview.action, "ready_to_import");
    const imported = await importer.apply(profile);
    assert.deepEqual(imported, { imported: true, alreadyImported: false, matches: true });

    const loaded = await repository.read();
    assert.deepEqual(loaded, profile);

    const app = express();
    app.use(express.json());
    app.use("/api/profile", profileRoutes);
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}/api/profile`;
    const frontendSkills = await fetch(`${baseUrl}/skills?category=frontend`).then((response) =>
      response.json(),
    );
    assert.deepEqual(frontendSkills.map(({ id }) => id), ["test-sk-1"]);
    const featuredProjects = await fetch(`${baseUrl}/projects?featured=true`).then((response) =>
      response.json(),
    );
    assert.deepEqual(featuredProjects.map(({ id }) => id), ["test-pr-1"]);
    const currentExperience = await fetch(`${baseUrl}/experience?current=true`).then(
      (response) => response.json(),
    );
    assert.deepEqual(currentExperience.map(({ id }) => id), ["test-ex-1"]);

    const updated = await repository.update((current) => {
      current.personal.name = "Perfil actualizado";
      current.skills[0].visible = false;
      current.visits += 1;
      current.userIds.push("visitor-3");
      return current;
    });
    assert.equal(updated.personal.name, "Perfil actualizado");

    const updatedProfile = await repository.read();
    assert.equal(updatedProfile.personal.name, "Perfil actualizado");
    assert.equal(updatedProfile.skills[0].visible, false);
    assert.equal(updatedProfile.visits, 3);
    assert.deepEqual(updatedProfile.userIds, ["visitor-1", "visitor-2", "visitor-3"]);

    const repeat = await importer.apply(updatedProfile);
    assert.deepEqual(repeat, { imported: false, alreadyImported: true, matches: true });

    const conflict = await importer.apply({
      ...updatedProfile,
      personal: { ...updatedProfile.personal, name: "Perfil conflictivo" },
    });
    assert.deepEqual(conflict, { imported: false, alreadyImported: false, matches: false });
    assert.equal((await repository.read()).personal.name, "Perfil actualizado");

    console.log("SQL Server integration passed: read, update, route filters, JSON import, idempotency, and conflict protection.");
  } finally {
    if (server) {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    const {
      closeProfileRepository,
    } = require("../src/repositories/profile.repository");
    await closeProfileRepository();
    await repository.close();
  }
};

main().catch((error) => {
  console.error("SQL Server repository integration failed:", error.message);
  process.exitCode = 1;
});
