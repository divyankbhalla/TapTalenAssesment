const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

const CODE_LENGTH = 4;

export const generateShortCode = (): string => {
    let code = "";

    for (let i = 0; i < CODE_LENGTH; i++) {
        const index = Math.floor(
            Math.random() * CHARACTERS.length
        );

        code += CHARACTERS[index];
    }

    return code;
};