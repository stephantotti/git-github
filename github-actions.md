# 🚀 GitHub Actions (AWS + Terraform + Docker + DevSecOps) — **COMENTADO LINHA A LINHA**

---

```yaml
# Nome do workflow (aparece na aba Actions do GitHub)
name: CI/CD AWS DevSecOps Pipeline

# Eventos que disparam o pipeline (Trigger)
on:
  push:
    branches: [ "main" ]        # Executa quando há push na branch main
  pull_request:                # Executa em qualquer pull request (validação)

# Variáveis globais acessíveis em todos os jobs
env:
  AWS_REGION: us-east-1        # Região da AWS onde os recursos serão criados
  ECR_REPOSITORY: my-app      # Nome do repositório no ECR
  IMAGE_TAG: latest           # Tag da imagem Docker

# Definição dos jobs (etapas principais do pipeline)
jobs:

  # =========================
  # JOB 1: BUILD + TEST + SECURITY
  # =========================
  build-test-security:
    name: Build, Test and Security Scan   # Nome do job
    runs-on: ubuntu-latest               # Runner (máquina) onde o job será executado

    steps:                               # Lista de passos executados em sequência

      # Baixa o código do repositório para o runner
      - name: Checkout code
        uses: actions/checkout@v4        # Usa uma action pronta do GitHub

      # Instala o Node.js na versão especificada
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 18               # Define versão do Node

      # Instala dependências de forma otimizada (usa package-lock.json)
      - name: Install dependencies
        run: npm ci

      # Executa testes automatizados do projeto
      - name: Run tests
        run: npm test

      # Executa análise de qualidade de código (lint)
      - name: Run lint
        run: npm run lint

      # 🔐 Verifica vulnerabilidades nas dependências (NPM)
      - name: Run npm audit
        run: npm audit --audit-level=high  # Falha se encontrar vulnerabilidades HIGH+

      # 🔐 Inicializa análise estática de código (SAST)
      - name: Init CodeQL
        uses: github/codeql-action/init@v3
        with:
          languages: javascript           # Linguagem analisada

      # 🔐 Executa análise CodeQL
      - name: Analyze with CodeQL
        uses: github/codeql-action/analyze@v3

  # =========================
  # JOB 2: BUILD E PUSH DOCKER
  # =========================
  docker-build-push:
    name: Build and Push to ECR
    runs-on: ubuntu-latest

    needs: build-test-security  # Só executa se o job anterior tiver sucesso

    steps:

      # Baixa o código novamente (cada job roda isolado)
      - name: Checkout code
        uses: actions/checkout@v4

      # Configura credenciais da AWS usando secrets do GitHub
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}       # Access Key
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }} # Secret Key
          aws-region: $AWS_REGION                                   # Região definida no env

      # Faz login no Amazon ECR (registry de imagens Docker da AWS)
      - name: Login to Amazon ECR
        id: login-ecr                               # ID para reutilizar outputs
        uses: aws-actions/amazon-ecr-login@v2

      # Cria a imagem Docker localmente
      - name: Build Docker image
        run: |
          docker build -t $ECR_REPOSITORY:$IMAGE_TAG .   # Build usando Dockerfile

      # Marca a imagem com o endereço completo do ECR
      - name: Tag image
        run: |
          docker tag $ECR_REPOSITORY:$IMAGE_TAG \
          ${{ steps.login-ecr.outputs.registry }}/$ECR_REPOSITORY:$IMAGE_TAG

      # Envia a imagem para o ECR
      - name: Push image
        run: |
          docker push \
          ${{ steps.login-ecr.outputs.registry }}/$ECR_REPOSITORY:$IMAGE_TAG

  # =========================
  # JOB 3: TERRAFORM (INFRA)
  # =========================
  terraform:
    name: Terraform Apply
    runs-on: ubuntu-latest

    needs: docker-build-push   # Executa após build da imagem

    # Define diretório padrão para comandos terraform
    defaults:
      run:
        working-directory: ./infra   # Pasta onde está o código Terraform

    steps:

      # Baixa o código do repositório
      - name: Checkout code
        uses: actions/checkout@v4

      # Instala Terraform no runner
      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3

      # Inicializa backend, providers e módulos
      - name: Terraform Init
        run: terraform init

      # Valida sintaxe dos arquivos Terraform
      - name: Terraform Validate
        run: terraform validate

      # Gera plano de execução (o que será criado/alterado)
      - name: Terraform Plan
        run: terraform plan -out=tfplan

      # Aplica as mudanças na infraestrutura
      - name: Terraform Apply
        run: terraform apply -auto-approve tfplan  # Auto approve (cuidado em produção)

  # =========================
  # JOB 4: DEPLOY (ECS)
  # =========================
  deploy:
    name: Deploy to ECS
    runs-on: ubuntu-latest

    needs: terraform   # Executa após infra estar pronta

    steps:

      # Baixa o código
      - name: Checkout code
        uses: actions/checkout@v4

      # Configura credenciais AWS novamente
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: $AWS_REGION

      # Atualiza serviço ECS para forçar novo deploy
      - name: Deploy to ECS
        run: |
          aws ecs update-service \
            --cluster my-cluster \            # Nome do cluster ECS
            --service my-service \            # Nome do serviço
            --force-new-deployment           # Força criação de novos containers
```

---

# 🧠 Como ler esse pipeline (visão prática)

### 🔁 Ordem de execução

```
build-test-security
        ↓
docker-build-push
        ↓
terraform
        ↓
deploy
```

---

# 🔥 O que esse pipeline resolve na prática

✔ Evita subir código quebrado
✔ Bloqueia vulnerabilidades
✔ Garante build reprodutível
✔ Mantém infra versionada (Terraform)
✔ Faz deploy automatizado
✔ Segue boas práticas de cloud

---

# ⚠️ Melhorias reais de produção (importante)

Se você quiser deixar isso **nível empresa grande**, faria:

* 🔐 Usar **OIDC ao invés de Access Key**
* 🧠 Separar:

  * `plan` e `apply` com aprovação manual
* 📦 Versionar imagem com SHA (não `latest`)
* 🚀 Deploy com:

  * blue/green (CodeDeploy)
  * ou rolling controlado
* 📊 Adicionar:

  * Snyk / Trivy (container scan)
  * Testes de integração

---

Se quiser, o próximo passo mais valioso pra você (pelo seu perfil DevOps) seria:

👉 montar isso com **EKS + Helm + ArgoCD (GitOps real)**
ou
👉 adaptar isso para **multi-account com AFT (que você já usa)**

Só me fala qual direção 👍
