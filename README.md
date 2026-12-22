# Círculo

App Android nativa para manter contacto com as pessoas que lhe importam, pessoais ou profissionais. A app não obriga a nada, mas incentiva o contacto com lembretes, sugestões e ações rápidas. Funciona sem internet, não tem publicidade e os dados ficam no telemóvel. Requer Android 8.0 ou superior.

## Funcionalidades

- **Pessoas**: criadas à mão ou importadas dos contactos do telemóvel (opcional), com foto, telefone, email, aniversário, notas e grupos (Família, Amigos, Trabalho… configuráveis; uma pessoa pode estar em vários). A lista mostra a data e o meio do último contacto, filtra por grupo, pesquisa e ordena por tempo sem contacto.
- **Registo de contactos**: data (pode ser passada), meio (chamada, SMS, WhatsApp, Facebook, Messenger, Instagram, pessoalmente, email, outro) e nota. O histórico fica na ficha da pessoa.
- **Deteção de contactos recebidos** (opcional, com acesso às notificações): reconhece mensagens e chamadas de pessoas do círculo no WhatsApp, SMS, chamadas, Messenger, Instagram, Telegram, email e outras apps.
  - A correspondência é feita pelo nome completo ou pelo número de telefone.
  - Pode perguntar antes de registar, com um cartão em Hoje, ou registar logo.
  - O conteúdo das mensagens não é lido nem guardado, e o que o utilizador envia não é detetado.
- **Lembretes (modelo unificado)**: únicos ou recorrentes, com texto livre, vários por pessoa. São notificações normais. Enquanto não forem marcados como feitos, a notificação repete-se de N em N minutos (por defeito 5, configurável nas definições e em cada lembrete), com pausa noturna opcional. A notificação tem as ações **Feito**, **Adiar** e **Já falei**.
  - **Manter contacto**: frequência por pessoa (ex.: mensal). O prazo conta a partir do último contacto registado. Em "Já falei" indica-se a data real e o meio, e o próximo aviso é recalculado.
  - **Aniversários**: aviso no próprio dia e/ou X dias antes, configurável por pessoa, e lembretes extra com texto próprio (ex.: comprar prenda 7 dias antes). Insistem até serem feitos. 29 de fevereiro conta como 28 nos anos comuns.
- **Mensagens de aniversário**: no dia, a app sugere 3 a 4 mensagens da biblioteca (curtas ou longas, conforme a preferência da pessoa) e evita as já enviadas. A mensagem pode ser editada e enviada por WhatsApp, SMS ou pelo menu de partilha, e fica registada no histórico com a data.
- **Biblioteca de modelos**: modelos incluídos por tipo (aniversário, saudade, profissional) e tamanho (curta, longa). O utilizador pode criar, editar e apagar modelos. Variáveis: `{nome}`, `{primeiro_nome}`, `{idade}`. Sem IA nem APIs pagas.
- **Incentivo**:
  - Ações rápidas: ligar, WhatsApp, SMS ou email com um toque, já com mensagem sugerida. Ao voltar, a app propõe registar o contacto.
  - Saúde da relação: anel verde, amarelo ou vermelho conforme o tempo desde o último contacto face à frequência.
  - Sugestões diárias: notificação de manhã com 2 a 4 pessoas a contactar hoje.
  - Metas semanais (ex.: 5 pessoas por semana) e série de semanas seguidas cumpridas.
  - Temas de conversa: antes de contactar, mostra as notas, a última interação, as pessoas ligadas e os gostos.
  - Widget com as pessoas há mais tempo sem contacto e os próximos aniversários.
- **Ligações entre pessoas** (cônjuge, filho, pai/mãe, colega…), guardadas nos dois sentidos e mostradas nos temas de conversa.
- **Preferências e ideias de prenda** por pessoa, mostradas nos avisos de aniversário.
- **Resumo mensal**: notificação no dia 1 e ecrã com quem contactou, quem ficou atrasado, aniversários do mês seguinte e evolução das metas.
- **Cópia de segurança**: a cópia automática do Android guarda os dados no Google Drive da conta Google do telemóvel e repõe-nos ao reinstalar ou num telemóvel novo, sem login na app. Há também exportação e restauro manual em JSON, com as fotos incluídas; o Google Drive pode ser escolhido como destino.
- Visual quente (coral, creme e amarelo) com a letra Nunito, e tema claro, escuro ou automático.

## Versão para iPhone

A pasta `docs/` tem uma versão web (PWA) da app para iPhone, publicada com o GitHub Pages. Não precisa da App Store, de um Mac nem de conta de programador da Apple. Os dados ficam só no telemóvel (IndexedDB), a app não tem servidor e abre sem internet.

**Publicar (uma vez)**: em **Settings → Pages**, escolher **Deploy from a branch**, o ramo principal do repositório e a pasta `/docs`. O endereço fica https://jokasman.github.io/friends_app/

**Instalar no iPhone**: abrir o endereço no Safari, tocar em **Partilhar → Adicionar ao ecrã principal** e abrir pelo ícone.

Diferenças face ao Android, por limites do iPhone:

| Android | iPhone |
|---|---|
| Notificações que insistem até serem feitas | Avisos no Calendário do iPhone: a app gera um ficheiro `.ics` com os aniversários, os lembretes criados à mão e um aviso regular para abrir o Círculo. Avisam uma vez e não têm "Adiar" nem "Já falei". |
| "Manter contacto" avisa por pessoa | Vê-se ao abrir a app (Hoje e Lembretes); o aviso regular do Calendário lembra de a abrir |
| Importar diretamente dos contactos | Importar um ficheiro `.vcf` exportado pela app Contactos |
| Cópia automática no Google Drive | Exportação manual (por exemplo, para o iCloud Drive) |
| Deteção de contactos recebidos e widget | Não existem |

As cópias de segurança têm o mesmo formato nas duas versões, por isso passam de uma para a outra.

Ao mudar ficheiros de `docs/`, subir `CACHE` em `docs/sw.js` e `VERSAO` em `docs/app.js`. A lógica sem interface está em `docs/nucleo.js` (porte de `core/`, `Insights` e `Engine`): uma regra que mude no Android deve mudar também aí.

## Ecrãs

Hoje · Pessoas · Lembretes · Modelos (navegação inferior), Ficha da pessoa, Mensagem de aniversário, Resumo mensal e Definições (cópia de segurança, horários das notificações, metas, grupos, importação, tema).

## Estrutura

```
AndroidManifest.xml
res/                     recursos (cores, temas, ícones, widget, regras de cópia de segurança)
src/pt/relacoes/core/    lógica pura e testável (datas, aniversários, recorrência, saúde, metas, modelos)
src/pt/relacoes/data/    SQLite, preferências, fotos, cópia de segurança, cálculos para os ecrãs
src/pt/relacoes/notify/  motor dos lembretes, alarmes e notificações
src/pt/relacoes/ui/      ecrãs e widget
test/                    testes da lógica (JVM)
tools/zipalign.py        alinhamento do APK
docs/                    versão para iPhone (PWA, GitHub Pages)
test/web/                testes da lógica da versão para iPhone (Node)
build.sh                 compilação sem Gradle
```

A app usa só o framework Android, sem bibliotecas externas.

## Compilar no GitHub (Actions)

O workflow `.github/workflows/build.yml` corre os testes da lógica e compila a app:

- **APK de preview sem assinatura**: em cada push para `main` e nas execuções manuais normais (artefacto `Relacoes-apk-preview-unsigned`).
- **APK assinado**: em **Actions → Build Android APK → Run workflow**, com a opção **Gerar um APK assinado** marcada, ou num push para `main` com `[signed-apk]` na mensagem do commit (artefacto `Relacoes-apk-assinado`).
- **Release**: em **Run workflow** com a opção **Publicar uma Release** marcada (usa a versão do `AndroidManifest.xml`), ou com uma tag `v*`. O APK fica anexado à Release e o link direto para a versão mais recente é sempre https://github.com/jokasman/friends_app/releases/latest/download/Relacoes.apk

Os APKs assinados precisam destes *Repository secrets* em **Settings → Secrets and variables → Actions**:

| Secret | Valor |
|---|---|
| `KEYSTORE_BASE64` | o ficheiro `release.jks` em base64 (`base64 -w0 release.jks`) |
| `KS_PASS` | a password da keystore e da chave |

A chave usa o alias `relacoes` (pode ser alterado com a variável `KS_ALIAS`). Guarde a keystore num local seguro: as atualizações da app têm de ser assinadas sempre com a mesma chave.

## Compilar localmente

Requisitos: JDK 17 ou superior, Python 3 e o Android SDK (build-tools 35 e platform android-35).

```bash
export ANDROID_HOME=~/Android/Sdk
export KS_PASS='a-sua-password'
cp /caminho/seguro/release.jks .   # a chave de assinatura (não está no repositório)
./build.sh                          # gera build/Relacoes.apk
UNSIGNED=1 ./build.sh               # ou um APK de preview sem assinatura
```

## Testes

```bash
mkdir -p build/test
javac -encoding UTF-8 -d build/test src/pt/relacoes/core/*.java test/*.java
java -cp build/test CoreTest
node --test test/web/*.test.js      # versão para iPhone
```

## Fora do âmbito da v1

- Deteção de contactos enviados pelo utilizador (o Android só mostra notificações do que é recebido).
- Geração de mensagens com IA.
- Login Google e Drive API: substituídos pela cópia automática do Android e pela exportação manual (não precisam de configuração no Google Cloud).

## Créditos

Letra Nunito © The Nunito Project Authors, licença SIL Open Font License 1.1 (`fonts/OFL-Nunito.txt`).
