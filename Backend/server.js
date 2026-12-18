
import app from "./src/app.js";
import { PORT } from "./src/config/env.js";
import logger from "./src/libs/logger.js";

app.listen(PORT, () => {
  logger.info(`✅ Backend: http://localhost:${PORT}`);
});
