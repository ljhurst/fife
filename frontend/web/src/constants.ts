const API_URL = 'https://fi37z0j9pg.execute-api.us-east-1.amazonaws.com/prod';

const SITE_NAME = 'FiFE';
const SITE_EMOJI = '🪈';
const SITE_TITLE = `${SITE_NAME} ${SITE_EMOJI}`;
const SITE_DESCRIPTION = 'Finance for Everyone';

const ROUTES = Object.freeze({
    HOME: '/',
    WORK_401K: 'work/401k/',
    WORK_ESPP: 'work/espp/',
    WORK_PAYCHECK: 'work/paycheck/',
    MY_SETTINGS: 'my/settings/',
    AUTH_AFTER_LOGIN: 'auth/after-login/',
});

export { API_URL, SITE_NAME, SITE_EMOJI, SITE_TITLE, SITE_DESCRIPTION, ROUTES };
