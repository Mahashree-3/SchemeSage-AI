/**
 * api.js - Centralized API layer for SchemeSage AI
 *
 * All HTTP calls to the FastAPI backend live here.
 * - If the backend at http://localhost:8000 is offline/unreachable (network error),
 *   falls back to realistic mock data and flags `isMock: true`.
 * - If the backend responds with an HTTP error (e.g. 500/502), throws a friendly
 *   Error so the UI can display a retry button.
 */

const API_BASE_URL = 'http://localhost:8000'

/**
 * Generates realistic mock answers and PDF citations when the backend is offline.
 * @param {string} question - The user's question
 * @param {'en' | 'ta'} language - Desired response language
 * @returns {Promise<{ answer: string, sources: Array<{ title: string, page: number }>, isMock: boolean }>}
 */
async function getMockResponse(question, language) {
  await new Promise((resolve) => setTimeout(resolve, 900))

  const normalized = question.toLowerCase()

  if (language === 'ta' || /[\u0B80-\u0BFF]/.test(question)) {
    if (normalized.includes('energy') || question.includes('மின்சார')) {
      return {
        isMock: true,
        answer:
          'தமிழ்நாடு எரிசக்தித் துறை குடிமக்கள் சாசனத்தின்படி, புதிய மின் இணைப்பு வழங்குதல், மின் கட்டணப் புகார்களைத் தீர்த்தல், விவசாயத்திற்கான இலவச மின்சார சேவைகள் மற்றும் சூரிய சக்தி திட்டங்கள் முக்கிய சேவைகளாக வழங்கப்படுகின்றன.',
        sources: [{ title: 'energy_e_cc_2020_21.pdf', page: 4 }],
      }
    }

    return {
      isMock: true,
      answer:
        'ஆதி திராவிடர் மற்றும் பழங்குடியினர் நலத்துறையின் கீழ் பள்ளி மற்றும் கல்லூரி மாணவர்களுக்கான கல்வி உதவித்தொகை, இலவச விடுதி வசதிகள், இலவச சைக்கிள் திட்டம் மற்றும் உயர் கல்வி ஊக்கத்தொகை போன்ற பல நலத்திட்டங்கள் செயல்படுத்தப்படுகின்றன.',
      sources: [
        { title: 'adtw_e_cc_2024_25.pdf', page: 6 },
        { title: 'adtw_e_cc_2024_25.pdf', page: 14 },
      ],
    }
  }

  if (normalized.includes('energy') || normalized.includes('electricity') || normalized.includes('power')) {
    return {
      isMock: true,
      answer:
        'According to the Energy Department Citizen Charter, key services include processing new domestic, commercial, and agricultural electricity connections, addressing billing and metering grievances, restoring power supply interruptions, and promoting renewable solar energy programmes.',
      sources: [
        { title: 'energy_e_cc_2020_21.pdf', page: 5 },
        { title: 'energy_e_cc_2020_21.pdf', page: 11 },
      ],
    }
  }

  if (normalized.includes('special programme') || normalized.includes('spi') || normalized.includes('policy')) {
    return {
      isMock: true,
      answer:
        'The Special Programme Implementation Department Policy Note covers flagship state initiatives including Naan Mudhalvan (skill development for youth), Illam Thedi Kalvi, Chief Minister’s Breakfast Scheme, and monitoring of priority welfare programmes across Tamil Nadu.',
      sources: [
        { title: 'spi_e_pn_2024_25.pdf', page: 3 },
        { title: 'spi_e_pn_2024_25.pdf', page: 14 },
      ],
    }
  }

  if (normalized.includes('student') || normalized.includes('scholarship') || normalized.includes('adi dravidar')) {
    return {
      isMock: true,
      answer:
        'For Adi Dravidar and Tribal students, the department provides Pre-Matric and Post-Matric Scholarships, free hostel accommodation with nutritious meals, free textbooks and uniforms, bicycles for higher secondary students, and special coaching for competitive examinations.',
      sources: [
        { title: 'adtw_e_cc_2024_25.pdf', page: 12 },
        { title: 'adtw_e_cc_2024_25.pdf', page: 14 },
        { title: 'adtw_e_cc_2023_24.pdf', page: 7 },
      ],
    }
  }

  return {
    isMock: true,
    answer:
      'Based on the Tamil Nadu Citizen Charters and Policy Notes, citizens can access welfare schemes across the Adi Dravidar & Tribal Welfare Department, Energy Department, Special Programme Implementation, Health, School Education, Finance, Highways, and Public departments.',
    sources: [
      { title: 'adtw_e_cc_2024_25.pdf', page: 2 },
      { title: 'spi_e_pn_2024_25.pdf', page: 1 },
    ],
  }
}

/**
 * Sends a question to the SchemeSage AI backend and returns the cited answer.
 * Falls back to mock data only when the backend server is offline/unreachable.
 *
 * @param {string} question - The user's question text
 * @param {'en' | 'ta'} language - Output language code ('en' or 'ta')
 * @returns {Promise<{ answer: string, sources: Array<{ title: string, page: number }>, isMock: boolean }>}
 */
export async function askQuestion(question, language = 'en') {
  let response

  try {
    response = await fetch(`${API_BASE_URL}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question, language }),
    })
  } catch (networkError) {
    // Network error (connection refused / offline) -> serve mock fallback
    console.warn('Backend unreachable, using offline mock response:', networkError.message)
    return getMockResponse(question, language)
  }

  // Server responded with an HTTP error (e.g., missing GEMINI_API_KEY or upstream error)
  if (!response.ok) {
    let detail = ''
    try {
      const errBody = await response.json()
      detail = errBody?.detail ? ` (${errBody.detail})` : ''
    } catch {
      // Ignore JSON parse failure on error body
    }
    throw new Error(
      `The server returned an error (status ${response.status})${detail}. Please try again.`
    )
  }

  const data = await response.json()

  return {
    answer: data.answer || 'No answer returned by the server.',
    sources: Array.isArray(data.sources) ? data.sources : [],
    isMock: false,
  }
}
