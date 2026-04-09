import axios from 'axios';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

export interface RecipeResponse {
  itemName: string;
  ingredients: string[];
}

export async function getRecipeIngredients(userInput: string): Promise<RecipeResponse> {
  if (!API_KEY) {
    throw new Error("API Key Gemini tidak ditemukan. Harap isi di file .env");
  }

  const prompt = `Analisis permintaan berikut: "${userInput}".
  Ekstrak nama makanan/resep utamanya saja (misal: "Nasi Goreng") dan daftar bahan-bahannya.
  Berikan hasil dalam format JSON objek dengan struktur:
  {
    "itemName": "Nama Makanan",
    "ingredients": ["Bahan 1", "Bahan 2"]
  }
  Hanya berikan JSON saja tanpa teks lain atau markdown code block. Gunakan bahasa Indonesia.`;

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const data = response.data;
    const text = data.candidates[0].content.parts[0].text;
    
    // Bersihkan teks (terkadang AI memberikan markdown ```json ... ```)
    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    const parsed = JSON.parse(jsonStr);
    
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.ingredients)) {
      return {
        itemName: parsed.itemName || userInput,
        ingredients: parsed.ingredients
      };
    }
    
    throw new Error("Format respon AI tidak valid");
  } catch (error) {
    console.error("Gemini Error:", error);
    if (axios.isAxiosError(error)) {
        if (error.response?.status === 503) {
            throw new Error("Sistem AI Google sedang sibuk (Overload). Silakan coba beberapa saat lagi.");
        }
        if (error.response?.data?.error?.message) {
            throw new Error(error.response.data.error.message);
        }
    }
    throw error;
  }
}
