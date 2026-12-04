# Quest Notifier — Discoby Monitor

Bot que monitora o canal de quests do Discoby e reposta as novas num canal seu.

## Configuração

1. Copia o `.env.example` pra `.env`:
```
cp .env.example .env
```

2. Preenche o `.env` com seus dados:
- `BOT_TOKEN` → token do seu bot (discord.com/developers)
- `SOURCE_CHANNEL_ID` → ID do canal #questnotify do Discoby
- `DEST_CHANNEL_ID` → ID do seu canal onde vai notificar
- `DEST_GUILD_ID` → ID do seu servidor

3. Instala as dependências:
```
npm install
```

4. Roda:
```
npm start
```

## No host (fed host)

```bash
git clone https://github.com/SEU_USUARIO/quest-notifier.git
cd quest-notifier
npm install
# cria o .env manualmente com os dados
npm start
# ou com pm2:
pm2 start quest-notifier.js --name quest-notifier
pm2 save
```

## Importante

- O bot precisa estar **no servidor do Discoby** com permissão de ler mensagens
- Habilita o intent **MESSAGE CONTENT** no portal do Discord Developer
- O `.env` nunca vai pro GitHub (já está no .gitignore)
