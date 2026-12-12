<script>
	import { goto } from '$app/navigation';
	import { getLeagueTransactions, getLeagueTeamManagers, loadPlayers, waitForAll } from '$lib/utils/helper';
	import LinearProgress from '@smui/linear-progress';
	import { onMount } from 'svelte';
	import TradeTransaction from './TradeTransaction.svelte';
	import WaiverTransaction from './WaiverTransaction.svelte';

	let loading = true;
	let players;
	let transactions;
    let leagueTeamManagers;

	// LS-08: if Sleeper (or the players list) doesn't answer, show a line and a
	// Try again link instead of "Loading" forever. One quiet retry first, since
	// most failures are a single dropped request.
	let failed = false;
	const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

	const load = async () => {
		failed = false;
		loading = true;
		for (let attempt = 0; attempt < 2; attempt++) {
			try {
				const [transactionsData, playersData, leagueTeamManagersData] = await waitForAll(getLeagueTransactions(true),loadPlayers(null), getLeagueTeamManagers());
				players = playersData.players;
				transactions = transactionsData.transactions;
				leagueTeamManagers = leagueTeamManagersData;
				loading = false;

				// background refreshes: a failure here keeps the cached moves on screen
				try {
					if(transactionsData.stale) {
						const newTransactions = await getLeagueTransactions(true, true);
						transactions = newTransactions.transactions;
					}
					if(playersData.stale) {
						const newPlayersData = await loadPlayers(true);
						players = newPlayersData.players;
					}
				} catch (err) {
					console.error(err);
				}
				return;
			} catch (err) {
				console.error(err);
				if (attempt === 0) await sleep(2000);
			}
		}
		loading = false;
		failed = true;
	};

	onMount(load);
</script>

<style>
	.transactions {
		position: relative;
		width: 100%;
		z-index: 1;
	}

	p {
		text-align: center;
	}

	h5 {
		text-align: center;
		margin: 10px auto 16px;
	}

	.link {
		cursor: pointer;
		color: #888;
		padding: 10px 20px;
		margin-bottom: 10px;
	}

	.link:hover {
		color: #00316b;
	}

	.nothingYet {
		margin: 5em 0;
	}
</style>

<div class="transactions">
	{#if loading}
		<p>Loading league transactions...</p>
		<LinearProgress indeterminate />
	{:else if failed}
		<p class="nothingYet">League moves didn't load from Sleeper.<br /><span class="link" onclick={load}>( try again )</span></p>
	{:else}
		<!-- waiver -->
		{#if transactions.waivers.length}
			<h5>Recent Waiver Moves</h5>
			{#each transactions.waivers as transaction }
				<WaiverTransaction {players} {transaction} {leagueTeamManagers} />
			{/each}

			<p onclick={() => goto("/transactions?show=waiver&query=&page=1")} class="link">( view more )</p>
		{:else}
			<p class="nothingYet">No waiver moves have been made yet...</p>
		{/if}

		{#if transactions.waivers.length && transactions.trades.length}
			<br />
		{/if}

		<!-- trades -->
		{#if transactions.trades.length}
			<h5>Recent Trades</h5>
			{#each transactions.trades as transaction }
				<TradeTransaction {players} {transaction} {leagueTeamManagers} />
			{/each}

			<p onclick={() => goto("/transactions?show=trade&query=&page=1")} class="link">( view more )</p>
		{:else}
			<p class="nothingYet">No trades have been made yet...</p>
		{/if}
	{/if}
</div>