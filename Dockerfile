# 1. Use the latest stable LTS
FROM ubuntu:24.04

# 2. Prevent interactive prompts during build
ENV DEBIAN_FRONTEND=noninteractive

# 3. Install TeX Live + Node dependencies
RUN apt-get update && apt-get install -y \
    texlive-full \
    texlive-latex-extra \
    texlive-fonts-recommended \
    texlive-fonts-extra \
    build-essential \
    curl \
    git \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# 4. Harden TeX input path access (disallow reading arbitrary parent/system files)
RUN printf "\nopenin_any = p\nopenout_any = p\nshell_escape = f\n" >> /etc/texmf/web2c/texmf.cnf

# 5. Install Node.js 22 LTS
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y nodejs

# 6. Set up unprivileged runtime user and working directory
WORKDIR /app
RUN useradd --create-home --shell /bin/bash appuser

# 7. Install dependencies and build
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build && chown -R appuser:appuser /app

USER appuser

EXPOSE 3000

CMD ["npm", "run", "start"]
