import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import bodyParser from 'body-parser';
import depthLimit from 'graphql-depth-limit';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import responseCachePlugin from '@apollo/server-plugin-response-cache';
import { config } from './config/env.js';
import { typeDefs } from './schema/typeDefs.js';
import { resolvers } from './schema/resolvers.js';
import { createContextFactory } from './auth/context.js';
import { httpLogger, logger } from './utils/logger.js';

const bootstrap = async () => {
  const app = express();
  const httpServer = http.createServer(app);

  const limiter = rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    windowMs: 60 * 1000,
    limit: 120
  });

  app.use(helmet());
  app.use(
    cors({
      origin: config.clientOrigin,
      credentials: true
    })
  );
  app.use(limiter);
  app.use(compression());
  app.use(httpLogger);

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: Date.now() });
  });

  const schema = makeExecutableSchema({ typeDefs, resolvers });
  const contextFactory = await createContextFactory(config);

  const server = new ApolloServer({
    schema,
    cache: 'bounded',
    validationRules: [depthLimit(8)],
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer }), responseCachePlugin()]
  });

  await server.start();

  app.use(
    '/graphql',
    bodyParser.json({ limit: '1mb' }),
    expressMiddleware(server, {
      context: contextFactory.contextFunction
    })
  );

  const port = config.port;
  await new Promise<void>((resolve) => httpServer.listen({ port }, resolve));
  logger.info(`GraphQL server ready at http://localhost:${port}/graphql`);
};

bootstrap().catch((error) => {
  logger.error({ err: error }, 'Failed to start server');
  process.exitCode = 1;
});

