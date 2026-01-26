/**
 * State Service
 *
 * Purpose: Manage state/province data for address management
 *
 * Responsibilities:
 * - Retrieve states by country
 * - Cache state data for performance
 * - Provide state lookup functionality
 *
 * Business Rules:
 * - States are read-only reference data
 * - Default to India (IN) if no country specified
 * - Results are cacheable for long periods
 */

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * State type from database
 */
export interface State {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * State filters for querying
 */
export interface StateFilters {
  countryCode?: string;
}

/**
 * State response type (simplified for API)
 */
export interface StateResponse {
  id: string;
  code: string;
  name: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * StateService
 *
 * Purpose: Manage state/province reference data
 *
 * Responsibilities:
 * - Retrieve states by country code
 * - Provide consistent state data across the platform
 *
 * Business Rules:
 * - States are reference data (read-only)
 * - Default country is India (IN)
 * - Results should be cached by API layer
 */
export class StateService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find states by country code
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options (countryCode)
   * @returns Array of states
   *
   * Business Logic:
   * - Defaults to India (IN) if no country specified
   * - Returns states ordered alphabetically by name
   * - Returns only essential fields (id, code, name)
   */
  static async findByCountry(
    tenantId: string,
    filters: StateFilters = {},
  ): Promise<StateResponse[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const countryCode = filters.countryCode || "IN";

    const states = await db.state.findMany({
      where: {
        countryCode,
      },
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return states;
  }

  /**
   * Find state by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - State ID
   * @returns State or null
   */
  static async findById(tenantId: string, id: string): Promise<State | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const state = await db.state.findUnique({
      where: { id },
    });

    return state;
  }

  /**
   * Find state by code
   *
   * @param tenantId - Tenant identifier
   * @param code - State code (e.g., "TN", "KA")
   * @param countryCode - Country code (default: "IN")
   * @returns State or null
   */
  static async findByCode(
    tenantId: string,
    code: string,
    countryCode: string = "IN",
  ): Promise<State | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const state = await db.state.findFirst({
      where: {
        code,
        countryCode,
      },
    });

    return state;
  }
}
