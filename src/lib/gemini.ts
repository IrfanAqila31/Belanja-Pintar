const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

export async function getRecipeIngredients(recipeName: string): Promise<string[]> {
  if (!API_KEY) {
    throw new Error("API Key Gemini tidak ditemukan. Harap isi di file .env");
  }

  const prompt = `Berikan daftar bahan-bahan mentah untuk membuat "${recipeName}" dalam format JSON array of strings. 
  Hanya berikan array-nya saja, tanpa teks penjelasan lain. Contoh: ["Bahan 1", "Bahan 2", "Bahan 3"]. 
  Gunakan bahasa Indonesia.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Gagal menghubungi AI");
    }

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text;
    
    // Bersihkan teks (terkadang AI memberikan markdown ```json ... ```)
    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    const ingredients = JSON.parse(jsonStr);
    
    if (Array.isArray(ingredients)) {
      return ingredients;
    }
    
    return [];
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
}
