import { getProfessionalProfile, updateProfessionalProfile } from "./professionalProfile";

// Mismo scaffold que studentProfile.test.ts / progressAggregation.test.ts.
const mockMemory = new Map<string, string>();

jest.mock("@/database/localStore", () => ({
  localStore: {
    set: jest.fn((key: string, value: any) => {
      mockMemory.set(key, typeof value === "object" ? JSON.stringify(value) : value);
    }),
    getObject: jest.fn((key: string) => {
      const raw = mockMemory.get(key);
      return raw ? JSON.parse(raw) : null;
    }),
    getString: jest.fn((key: string) => mockMemory.get(key)),
    delete: jest.fn((key: string) => mockMemory.delete(key)),
    clearAll: jest.fn(() => mockMemory.clear()),
  },
}));

beforeEach(() => {
  mockMemory.clear();
});

describe("getProfessionalProfile", () => {
  it("siembra el default y lo persiste la primera vez que se lee", () => {
    const profile = getProfessionalProfile();
    expect(profile.invite_code).toBe("GYM-K3M9");
    expect(mockMemory.has("professional_profile")).toBe(true);
  });

  it("devuelve el perfil ya guardado en vez de re-sembrar el default", () => {
    getProfessionalProfile();
    const updated = updateProfessionalProfile({ bio: "Coach certificado" });
    expect(getProfessionalProfile()).toEqual(updated);
  });
});

describe("updateProfessionalProfile", () => {
  it("mezcla los cambios preservando el resto del perfil (ej. invite_code)", () => {
    const updated = updateProfessionalProfile({ bio: "Especialista en fuerza", role_id: 2 });
    expect(updated.bio).toBe("Especialista en fuerza");
    expect(updated.role_id).toBe(2);
    expect(updated.invite_code).toBe("GYM-K3M9");
  });

  it("persiste el cambio para la siguiente lectura", () => {
    updateProfessionalProfile({ bio: "Nutrición deportiva" });
    expect(getProfessionalProfile().bio).toBe("Nutrición deportiva");
  });
});
