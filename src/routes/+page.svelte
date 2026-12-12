<script>
	import LinearProgress from '@smui/linear-progress';
	import { getNflState, leagueName, getAwards, getLeagueTeamManagers, homepageText, managers, gotoManager, enableBlog, waitForAll } from '$lib/utils/helper';
	import { Transactions, PowerRankings, HomePost} from '$lib/components';
	import ThisWeek from '$lib/Charts/ThisWeek.svelte';
	import HomeHero from '$lib/Charts/HomeHero.svelte';
	import PowerBoard from '$lib/Charts/PowerBoard.svelte';
	import PowerLines from '$lib/Charts/PowerLines.svelte';
	import HelpWanted from '$lib/Charts/HelpWanted.svelte';
	import WhatsNew from '$lib/Charts/WhatsNew.svelte';
	import RecordWatch from '$lib/Charts/RecordWatch.svelte';
	import LatestNewsletters from '$lib/Charts/LatestNewsletters.svelte';
	import Podcast from '$lib/Charts/Podcast.svelte';
	import { getAvatarFromTeamManagers, getTeamFromTeamManagers } from '$lib/utils/helperFunctions/universalFunctions';
	import { games } from '$lib/utils/flpHistory';
	import Who from '$lib/Charts/Who.svelte';

    const nflState = getNflState();
    const podiumsData = getAwards();
    const leagueTeamManagersData = getLeagueTeamManagers();

    // Last champion from the league's own history, so the name reads like every
    // other name on the site (name, with that season's team name under it).
    const lastFinal = games.filter(g => g.label === 'Championship' && g.pa !== g.pb)
        .sort((a, b) => b.season - a.season)[0];
    const champOf = (year) => (lastFinal && lastFinal.season === Number(year)
        ? (lastFinal.pa > lastFinal.pb ? lastFinal.a : lastFinal.b) : null);
    // the template's "Welcome to ..." intro is gone; a league can still set a
    // one-line description in leagueInfo.js
    const intro = String(homepageText || '').replace(/<[^>]+>/g, '').trim();
</script>

<style>
    #home {
        display: flex;
        flex-wrap: nowrap;
        position: relative;
        overflow-y: hidden;
        z-index: 1;
    }

    #main {
        flex-grow: 1;
        min-width: 320px;
        margin: 0 auto;
        padding: 12px 0 40px;
    }

    .text {
        padding: 0 30px;
        max-width: 620px;
        margin: 0 auto;
    }

    .leagueData {
        position: relative;
        z-index: 1;
        width: 100%;
        min-width: 470px;
        max-width: 470px;
        min-height: 100%;
		background-color: var(--ebebeb);
        border-left: var(--eee);
		box-shadow: inset 8px 0px 6px -6px rgb(0 0 0 / 24%);
    }

    @media (max-width: 950px) {
        .leagueData {
            max-width: 100%;
            min-width: 100%;
            width: 100%;
		    box-shadow: none;
        }
        #home {
            flex-wrap: wrap;
        }
    }

    .transactions {
        display: block;
        width: 95%;
        margin: 10px auto;
    }

    .center {
        text-align: center;
    }

    h6 {
        text-align: center;
    }

    .homeBanner {
        background-color: var(--blueOne);
        color: #fff;
        padding: 0.5em 0;
        font-weight: 500;
        font-size: 1.5em;
    }

    /* champ styling */
    #currentChamp {
        padding: 25px 0;
		background-color: var(--f3f3f3);
        box-shadow: 5px 0 8px var(--champShadow);
        border-left: 1px solid var(--ddd);
    }

    #champ {
        position: relative;
        width: 150px;
        height: 150px;
        margin: 0 auto;
        cursor: pointer;
    }

    .first {
        position: absolute;
        transform: translate(-50%, -50%);
        width: 80px;
        height: 80px;
        border-radius: 100%;
        border: 1px solid #ccc;
        left: 50%;
        top: 43%;
    }

    .laurel {
        position: absolute;
        transform: translate(-50%, -50%);
        width: 135px;
        height: auto;
        left: 50%;
        top: 50%;
    }

    h4 {
        text-align: center;
        font-size: 1.8em;
        margin: 10px;
        font-style: italic;
    }

    .label :global(.tn) { font-size: 0.55em; font-style: normal; }
    .label {
        display: table;
        text-align: center;
        line-height: 1.1em;
        font-size: 1.7em;
        margin: 6px auto 10px;
        cursor: pointer;
    }
    
	:global(.curOwner) {
		font-size: 0.75em;
		color: #bbb;
		font-style: italic;
	}
</style>

<div id="home">
    <div id="main">
        {#if intro || enableBlog}
            <div class="text">
                <!-- homepageText: an optional one-line description, set in /src/lib/utils/leagueInfo.js -->
                {#if intro}{@html homepageText}{/if}
                {#if enableBlog}
                    <HomePost />
                {/if}
            </div>
        {/if}
        <WhatsNew />
        <RecordWatch mode="home" />
        <LatestNewsletters />
        <HomeHero />
        <PowerBoard />
<PowerLines />
        <ThisWeek />
        <Podcast />
        <HelpWanted />
    </div>
    
    <div class="leagueData">
        <div class="homeBanner">
            {#await nflState}
                <div class="center">Retrieving NFL state...</div>
                <LinearProgress indeterminate />
            {:then nflStateData}
                <div class="center">NFL {nflStateData.season} 
                    {#if nflStateData.season_type == 'pre'}
                        Preseason
                    {:else if nflStateData.season_type == 'post'}
                        Postseason
                    {:else}
                        Season - {nflStateData.week > 0 ? `Week ${nflStateData.week}` : "Preseason"}
                    {/if}
                </div>
            {:catch}
                <!-- LS-08: Sleeper didn't answer; never print the raw JavaScript error -->
                <div class="center">NFL week unavailable</div>
            {/await}
        </div>

        <div id="currentChamp">
            {#await waitForAll(podiumsData, leagueTeamManagersData)}
                <p class="center">Retrieving awards...</p>
                <LinearProgress indeterminate />
            {:then [podiums, leagueTeamManagers]}
                {#if podiums[0]}
                    <h4>{podiums[0].year} Fantasy Champ</h4>
                    <div id="champ" onclick={() => {if(managers.length) gotoManager({year: podiums[0].year, leagueTeamManagers, rosterID: parseInt(podiums[0].champion)})}} >
                        <img src="{getAvatarFromTeamManagers(leagueTeamManagers, podiums[0].champion, podiums[0].year)}" class="first" alt="champion" />
                        <img src="/laurel.png" class="laurel" alt="laurel" />
                    </div>
                    <span class="label" onclick={() => gotoManager({year: podiums[0].year, leagueTeamManagers, rosterID: parseInt(podiums[0].champion)})} >{#if champOf(podiums[0].year)}<Who h={champOf(podiums[0].year)} season={podiums[0].year} link={false} />{:else}{getTeamFromTeamManagers(leagueTeamManagers, podiums[0].champion, podiums[0].year).name}{/if}</span>
                {:else}
                    <p class="center">No former champs.</p>
                {/if}
            {:catch}
                <!-- LS-08: Sleeper didn't answer. The champion still comes from the
                     league's own history file, which needs no network call. -->
                {#if lastFinal}
                    <h4>{lastFinal.season} Fantasy Champ</h4>
                    <span class="label"><Who h={champOf(lastFinal.season)} season={lastFinal.season} link={false} /></span>
                {:else}
                    <p class="center">The last champion didn't load from Sleeper. Refresh in a minute.</p>
                {/if}
            {/await}
        </div>

        <div class="transactions" >
            <Transactions />
        </div>
    </div>
</div>