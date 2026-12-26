
// import api from "./api";

// const aiService = {
//   async askQuestion(question) {
//     return api.post("/matches/demo/ask", { question });
//   },
// };

// export default aiService;



import api from "./api";

const aiService = {
  async askQuestion(question) {
    return await api.post("/matches/demo/ask", {
      question,
    });
  },

  async getHistory() {
    return await api.get("/matches/demo/ask/history");
  },
};

export default aiService;

